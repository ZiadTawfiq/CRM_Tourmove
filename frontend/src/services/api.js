import { STATUS, TYPE_LEAD, ROLES } from '../types/crmConstants';

const API_BASE =
  localStorage.getItem('tourmove_api_base') ||
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_BASE ||
  'http://localhost:5207/api';
const STORAGE_KEY_AUTH = 'tourmove_crm_auth_v2';
localStorage.removeItem('tourmove_crm_auth_v1');

const ROLE_STR_TO_NUM = {
  Admin: ROLES.Admin,
  SalesRep: ROLES.SalesRep,
  TeamLeader: ROLES.TeamLeader,
  Marketer: ROLES.Marketer,
};

const STATUS_STR_TO_NUM = {
  FreshLead: STATUS.FreshLead,
  FollowUp: STATUS.FollowUp,
  Cancellation: STATUS.Cancellation,
  Reservation: STATUS.Reservation,
  Orientation: STATUS.Orientation,
};

const STATUS_NUM_TO_STR = {
  [STATUS.FreshLead]: 'FreshLead',
  [STATUS.FollowUp]: 'FollowUp',
  [STATUS.Cancellation]: 'Cancellation',
  [STATUS.Reservation]: 'Reservation',
  [STATUS.Orientation]: 'Orientation',
};

const TYPE_STR_TO_NUM = {
  Rent: TYPE_LEAD.Rent,
  Sale: TYPE_LEAD.Sale,
};

const TYPE_NUM_TO_STR = {
  [TYPE_LEAD.Rent]: 'Rent',
  [TYPE_LEAD.Sale]: 'Sale',
};

function getAuthHeaders(extra = {}) {
  const session = CRM_API.getCurrentUser();
  return {
    'Content-Type': 'application/json',
    ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
    ...extra,
  };
}

let refreshPromise = null;

async function tryRefreshToken() {
  if (refreshPromise) return refreshPromise;

  const session = CRM_API.getCurrentUser();
  if (!session?.refreshToken) return null;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(session.refreshToken),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const updatedSession = {
        ...session,
        token: data.token,
        refreshToken: data.refreshToken || session.refreshToken,
        expiration: data.expiration,
      };
      localStorage.setItem(STORAGE_KEY_AUTH, JSON.stringify(updatedSession));
      return updatedSession;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function apiRequest(path, options = {}, isRetry = false) {
  // Proactively refresh access token if expired or expiring within 60 seconds
  if (!isRetry) {
    const session = CRM_API.getCurrentUser();
    if (session?.expiration && session?.refreshToken) {
      const expiresAt = new Date(session.expiration).getTime();
      if (Date.now() >= expiresAt - 60000) {
        await tryRefreshToken();
      }
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: getAuthHeaders(options.headers || {}),
  });

  if (res.status === 401 && !isRetry) {
    const refreshed = await tryRefreshToken();
    if (refreshed?.token) {
      return apiRequest(path, options, true);
    }
  }

  if (res.status === 204) return null;

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    if (res.status === 401) {
      localStorage.removeItem(STORAGE_KEY_AUTH);
      window.dispatchEvent(new Event('crm-unauthorized'));
      throw new Error('غير مصرح أو انتهت الجلسة، يرجى تسجيل الدخول.');
    }
    if (res.status === 403) {
      throw new Error(data?.message || 'ليس لديك صلاحية لتنفيذ هذا الإجراء.');
    }
    const rawStr = typeof data === 'string' ? data.trim() : '';
    const cleanText = rawStr && !rawStr.includes('at Microsoft.') && rawStr.length <= 220 ? rawStr : '';
    const msg =
      data?.message ||
      data?.title ||
      cleanText ||
      `حدث خطأ أثناء تنفيذ العملية (${res.status}).`;
    throw new Error(msg);
  }

  return data;
}

function normalizeRole(raw) {
  if (typeof raw === 'number') return raw;
  return ROLE_STR_TO_NUM[raw] || ROLES.SalesRep;
}

function normalizeLead(l) {
  return {
    ...l,
    status: typeof l.status === 'string' ? (STATUS_STR_TO_NUM[l.status] || STATUS.FreshLead) : l.status,
    typeLead: typeof l.typeLead === 'string' ? (TYPE_STR_TO_NUM[l.typeLead] || TYPE_LEAD.Sale) : l.typeLead,
    projectName: l.projectNames?.[0] || l.projectName || '',
    comments: (l.comments || []).map((c) => ({
      ...c,
      comment: c.text || c.comment || '',
      author: c.employeeName || c.author || 'المستخدم',
    })),
  };
}

function normalizeEmployee(e) {
  return {
    ...e,
    name: e.fullName || e.name || e.email,
    role: normalizeRole(e.role),
    teamLeaderIds: e.teamLeaderIds || [],
  };
}

function normalizeGroup(g) {
  return {
    ...g,
    teamLeadersIds: g.teamLeadersIds || [],
    employeesIds: g.employeesIds || [],
    projects: g.projects || [],
  };
}

export const CRM_API = {
  // ---------------- AUTH ----------------
  getCurrentUser() {
    const data = localStorage.getItem(STORAGE_KEY_AUTH);
    return data ? JSON.parse(data) : null;
  },

  async login({ email, password }) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: (email || '').trim(), password }),
    });

    if (!res.ok) {
      if (res.status === 401) {
        throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
      }
      throw new Error('تعذر الاتصال بالسيرفر أثناء تسجيل الدخول.');
    }

    const data = await res.json();
    const sessionUser = {
      id: data.user?.id,
      fullName: data.user?.fullName || email,
      email: data.user?.email || email,
      role: normalizeRole(data.user?.role),
      token: data.token,
      refreshToken: data.refreshToken,
      expiration: data.expiration,
    };
    localStorage.setItem(STORAGE_KEY_AUTH, JSON.stringify(sessionUser));
    return sessionUser;
  },

  async registerEmployee({ fullName, email, password, role }) {
    const strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
    if (!strongRegex.test(password || '')) {
      throw new Error('كلمة المرور ضعيفة: يجب أن لا تقل عن 8 أحرف وتحتوي على حرف كبير وحرف صغير ورقم ورمز خاص.');
    }

    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role: Number(role),
      }),
    });
    return normalizeEmployee(data.user || data);
  },

  async resetPassword({ oldPassword, newPassword, confirmPassword }) {
    const strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
    if (!strongRegex.test(newPassword || '')) {
      throw new Error('كلمة المرور الجديدة ضعيفة: يجب أن لا تقل عن 8 أحرف وتحتوي على حرف كبير وحرف صغير ورقم ورمز خاص.');
    }
    if (newPassword !== confirmPassword) {
      throw new Error('كلمة المرور الجديدة وتأكيدها غير متطابقين.');
    }

    await apiRequest('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        oldPassword,
        newPassword,
        confirmPassword,
        token: '',
      }),
    });
    return true;
  },

  logout() {
    const session = this.getCurrentUser();
    if (session?.refreshToken && session?.token) {
      fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify(session.refreshToken),
      }).catch(() => {});
    }
    localStorage.removeItem(STORAGE_KEY_AUTH);
  },

  // ---------------- LEADS ----------------
  async getLeads() {
    const data = await apiRequest('/leads');
    return (data || []).map(normalizeLead);
  },

  async getLeadsPaged(pageNumber = 1, pageSize = 10) {
    const data = await apiRequest(`/leads/paged?pageNumber=${Number(pageNumber)}&pageSize=${Number(pageSize)}`);
    return {
      items: (data?.items || []).map(normalizeLead),
      totalItems: data?.totalItems ?? 0,
      totalPages: Math.max(1, data?.totalPages ?? 1),
    };
  },

  async getLeadById(id) {
    const data = await apiRequest(`/leads/${id}`);
    return data ? normalizeLead(data) : null;
  },

  async createLead(leadData) {
    const projects = await this.getProjects();
    const selectedProj = projects.find((p) => p.id === Number(leadData.projectId));
    const groupId = leadData.groupId || selectedProj?.groupId || 1;

    const payload = {
      name: leadData.name.trim(),
      phoneNumber: leadData.phoneNumber.trim(),
      projectId: Number(leadData.projectId),
      employeeId: leadData.employeeId || null,
      groupId: Number(groupId),
      channelId: leadData.channelId ? Number(leadData.channelId) : null,
      budget: leadData.budget ? Number(leadData.budget) : null,
      status: STATUS_NUM_TO_STR[leadData.status] || 'FreshLead',
      typeLead: TYPE_NUM_TO_STR[leadData.typeLead] || 'Rent',
    };

    const created = await apiRequest(`/leads?groupId=${Number(groupId)}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return normalizeLead(created);
  },

  async updateLead(id, updateData) {
    const current = await this.getLeadById(id);
    if (!current) return null;

    const currentProjectId = current.projectId ? Number(current.projectId) : null;
    const nextProjectId = updateData.projectId ? Number(updateData.projectId) : currentProjectId;
    const projectChanged = Boolean(currentProjectId && nextProjectId && currentProjectId !== nextProjectId);

    const nextBudget =
      updateData.budget === '' || updateData.budget === null
        ? null
        : updateData.budget !== undefined
        ? Number(updateData.budget)
        : current.budget ?? null;

    await apiRequest('/leads', {
      method: 'PUT',
      body: JSON.stringify({
        id: Number(id),
        name: updateData.name ?? current.name,
        phoneNumber: updateData.phoneNumber ?? current.phoneNumber,
        oldProjectId: projectChanged ? currentProjectId : null,
        newProjectId: projectChanged ? nextProjectId : null,
        employeeId: updateData.employeeId !== undefined ? (updateData.employeeId || null) : (current.employeeId || null),
        channelId: updateData.channelId ? Number(updateData.channelId) : (current.channelId || null),
        budget: nextBudget,
        typeLead: TYPE_NUM_TO_STR[updateData.typeLead ?? current.typeLead] || 'Sale',
      }),
    });
    return this.getLeadById(id);
  },

  async updateLeadStatus(id, newStatus, _reasonId = null, reasonText = '') {
    const statusStr = STATUS_NUM_TO_STR[Number(newStatus)] || 'FreshLead';
    const user = this.getCurrentUser();
    await apiRequest(`/leads/${id}/status?status=${statusStr}`, {
      method: 'PUT',
      body: JSON.stringify({
        text: reasonText || `تغيير الحالة إلى ${statusStr}`,
        leadId: Number(id),
        employeeId: user?.id || null,
        createdAt: new Date().toISOString(),
      }),
    });
    return this.getLeadById(id);
  },

  async getCommentsByLeadId(leadId) {
    const data = await apiRequest(`/comments/lead/${leadId}`);
    return (data || []).map((c) => ({
      ...c,
      comment: c.text || c.comment || '',
      author: c.employeeName || c.author || 'المستخدم',
    }));
  },

  async addComment(leadId, commentText) {
    const user = this.getCurrentUser();
    return apiRequest('/comments', {
      method: 'POST',
      body: JSON.stringify({
        text: commentText,
        leadId: Number(leadId),
        employeeId: user?.id || null,
        createdAt: new Date().toISOString(),
      }),
    });
  },

  async assignLead(leadId, employeeId) {
    await apiRequest(`/leads/assign?salesRepId=${encodeURIComponent(employeeId)}`, {
      method: 'POST',
      body: JSON.stringify([Number(leadId)]),
    });
    return this.getLeadById(leadId);
  },

  async getLeadHistory(leadId) {
    const data = await apiRequest(`/lead-history/${leadId}`);
    return data || [];
  },

  async deleteLead(id) {
    await apiRequest(`/leads/${id}`, { method: 'DELETE' });
    return true;
  },

  async getPendingDuplicates() {
    const data = await apiRequest('/lead-duplicates/pending');
    return data || [];
  },

  async reviewDuplicate(duplicateLeadId, action, newSalesRepId, channelId = null) {
    const channelParam = channelId ? `&channelId=${encodeURIComponent(channelId)}` : '';
    await apiRequest(
      `/lead-duplicates/${duplicateLeadId}/review?action=${encodeURIComponent(action)}&newSalesRepId=${encodeURIComponent(newSalesRepId)}${channelParam}`,
      { method: 'POST' }
    );
    return true;
  },

  async deleteDuplicate(duplicateLeadId) {
    await apiRequest(`/lead-duplicates/${duplicateLeadId}`, { method: 'DELETE' });
    return true;
  },

  // ---------------- PROJECTS ----------------
  async getProjects() {
    const data = await apiRequest('/projects');
    return data || [];
  },

  async createProject({ name, groupId }) {
    return apiRequest('/projects', {
      method: 'POST',
      body: JSON.stringify({
        name: name.trim(),
        groupId: groupId ? Number(groupId) : null,
      }),
    });
  },

  async updateProject(id, { name, groupId }) {
    await apiRequest('/projects', {
      method: 'PUT',
      body: JSON.stringify({
        id: Number(id),
        name: name.trim(),
        groupId: groupId ? Number(groupId) : null,
      }),
    });
    return true;
  },

  async deleteProject(id) {
    await apiRequest(`/projects/${id}`, { method: 'DELETE' });
    return true;
  },

  // ---------------- GROUPS ----------------
  async getGroups() {
    const data = await apiRequest('/groups');
    return (data || []).map(normalizeGroup);
  },

  async createGroup({ name, teamLeadersIds = [], employeesIds = [] }) {
    await apiRequest('/groups', {
      method: 'POST',
      body: JSON.stringify({
        name: name.trim(),
        teamLeaderIds: teamLeadersIds,
        salesRep: employeesIds,
      }),
    });

    // Fetch created group and assign team leaders / sales reps if selected
    const groups = await this.getGroups();
    const created = groups.find((g) => g.name === name.trim());
    if (created) {
      if (teamLeadersIds.length > 0) {
        await this.assignTeamLeadersToGroup(created.id, teamLeadersIds);
      }
      if (employeesIds.length > 0) {
        await this.assignSalesRepsToGroup(created.id, employeesIds);
      }
    }
    return created || { name };
  },

  async updateGroup(id, { name, projectIds = [] }) {
    const groups = await this.getGroups();
    const existing = groups.find((g) => g.id === Number(id));
    const currentProjectIds = projectIds.length > 0 ? projectIds : (existing?.projects || []).map((p) => p.id);

    await apiRequest(`/groups/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        id: Number(id),
        name: name.trim(),
        projectIds: currentProjectIds,
      }),
    });
    return true;
  },

  async deleteGroup(id) {
    await apiRequest(`/groups/${id}`, { method: 'DELETE' });
    return true;
  },

  async assignProjectToGroup(groupId, projectId) {
    if (groupId) {
      await apiRequest(`/groups/${groupId}/projects/${projectId}`, { method: 'POST' });
    } else {
      const projects = await this.getProjects();
      const proj = projects.find((p) => p.id === Number(projectId));
      if (proj?.groupId) {
        await apiRequest(`/groups/${proj.groupId}/projects/${projectId}`, { method: 'DELETE' });
      }
    }
    return true;
  },

  async assignTeamLeadersToGroup(groupId, teamLeaderIds) {
    await apiRequest(`/groups/${groupId}/team-leaders`, {
      method: 'POST',
      body: JSON.stringify(teamLeaderIds),
    });
    return true;
  },

  async removeTeamLeaderFromGroup(_groupId, _teamLeaderId) {
    throw new Error('إزالة Team Leader من المجموعة غير متاحة في الـ API حالياً.');
  },

  async assignSalesRepsToGroup(groupId, salesRepIds) {
    await apiRequest(`/groups/${groupId}/sales-reps`, {
      method: 'POST',
      body: JSON.stringify(salesRepIds),
    });
    return true;
  },

  async removeSalesRepFromGroup(_groupId, _salesRepId) {
    throw new Error('إزالة SalesRep من المجموعة غير متاحة في الـ API حالياً.');
  },

  // ---------------- CHANNELS ----------------
  async getChannels() {
    const data = await apiRequest('/channels');
    return data || [];
  },

  async createChannel({ name, isCampaign = false }) {
    return apiRequest('/channels', {
      method: 'POST',
      body: JSON.stringify({ name: name.trim(), isCampaign: Boolean(isCampaign) }),
    });
  },

  async updateChannel(id, { name, isCampaign = false }) {
    await apiRequest('/channels', {
      method: 'PUT',
      body: JSON.stringify({ id: Number(id), name: name.trim(), isCampaign: Boolean(isCampaign) }),
    });
    return true;
  },

  async deleteChannel(id) {
    await apiRequest(`/channels/${id}`, { method: 'DELETE' });
    return true;
  },

  // ---------------- EMPLOYEES ----------------
  async getEmployees() {
    const data = await apiRequest('/employees');
    return (data || []).map(normalizeEmployee);
  },

  async getEmployeesPaged(pageNumber = 1, pageSize = 10) {
    const data = await apiRequest(`/employees/paged?pageNumber=${Number(pageNumber)}&pageSize=${Number(pageSize)}`);
    return {
      items: (data?.items || []).map(normalizeEmployee),
      totalItems: data?.totalItems ?? 0,
      totalPages: Math.max(1, data?.totalPages ?? 1),
    };
  },

  async updateEmployee(id, { fullName, email, role }) {
    await apiRequest('/employees', {
      method: 'PUT',
      body: JSON.stringify({
        id,
        fullName: fullName.trim(),
        email: email.trim(),
        role: Number(role),
      }),
    });
    return true;
  },

  async deleteEmployee(id) {
    const currentUser = this.getCurrentUser();
    if (currentUser?.id === id) {
      throw new Error('لا يمكنك حذف حسابك الحالي أثناء تسجيل الدخول.');
    }
    await apiRequest(`/employees/${id}`, { method: 'DELETE' });
    return true;
  },

  // ---------------- OWNERS ----------------
  async getOwners() {
    const data = await apiRequest('/owners');
    return data || [];
  },

  async createOwner({ name, phoneNumber, employeeId }) {
    return apiRequest('/owners', {
      method: 'POST',
      body: JSON.stringify({
        name: name.trim(),
        phoneNumber: phoneNumber.trim(),
        employeeId: employeeId || null,
      }),
    });
  },

  async updateOwner(id, { name, phoneNumber, employeeId }) {
    await apiRequest('/owners', {
      method: 'PUT',
      body: JSON.stringify({
        id: Number(id),
        name: name.trim(),
        phoneNumber: phoneNumber.trim(),
        employeeId: employeeId || null,
      }),
    });
    return true;
  },

  async deleteOwner(id) {
    await apiRequest(`/owners/${id}`, { method: 'DELETE' });
    return true;
  },

  // ---------------- CANCELLATION REASONS ----------------
  async getCancellationReasons() {
    const data = await apiRequest('/cancellation-reasons');
    return data || [];
  },

  async createCancellationReason({ reason }) {
    return apiRequest('/cancellation-reasons', {
      method: 'POST',
      body: JSON.stringify({ reason: reason.trim() }),
    });
  },

  async updateCancellationReason(id, { reason }) {
    await apiRequest('/cancellation-reasons', {
      method: 'PUT',
      body: JSON.stringify({ id: Number(id), reason: reason.trim() }),
    });
    return true;
  },

  async deleteCancellationReason(id) {
    await apiRequest(`/cancellation-reasons/${id}`, { method: 'DELETE' });
    return true;
  },
};
