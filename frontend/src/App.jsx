import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import StatsCards from './components/StatsCards';
import LeadsTable from './components/LeadsTable';
import LeadDetailsModal from './components/LeadDetailsModal';
import CreateLeadModal from './components/CreateLeadModal';
import EditLeadModal from './components/EditLeadModal';
import AnalyticsView from './components/AnalyticsView';
import ProjectsView from './components/ProjectsView';
import ChannelsView from './components/ChannelsView';
import OwnersView from './components/OwnersView';
import CancellationReasonsView from './components/CancellationReasonsView';
import TeamView from './components/TeamView';
import SettingsView from './components/SettingsView';
import LoginView from './components/LoginView';
import ResetPasswordView from './components/ResetPasswordView';
import SignupView from './components/SignupView';
import { CRM_API } from './services/api';
import { STATUS, ROLES } from './types/crmConstants';
import { Home, Users, Building2, Share2, MoreHorizontal } from 'lucide-react';

const VIEW_TO_PATH = {
  leads: '/',
  dashboard: '/dashboard',
  projects: '/projects',
  channels: '/channels',
  owners: '/owners',
  cancellationReasons: '/cancellation-reasons',
  analytics: '/analytics',
  team: '/team',
  signup: '/signup',
  resetPassword: '/reset-password',
  settings: '/settings',
};

const PATH_TO_VIEW = {
  '/': 'leads',
  '/leads': 'leads',
  '/dashboard': 'dashboard',
  '/projects': 'projects',
  '/channels': 'channels',
  '/owners': 'owners',
  '/cancellation-reasons': 'cancellationReasons',
  '/analytics': 'analytics',
  '/team': 'team',
  '/signup': 'signup',
  '/reset-password': 'resetPassword',
  '/settings': 'settings',
};

function normalizePath(path) {
  const clean = (path || '/').split('?')[0].replace(/\/+$/, '');
  return (clean || '/').toLowerCase();
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => CRM_API.getCurrentUser());
  const [pathname, setPathname] = useState(() => normalizePath(window.location.pathname));
  const [authScreen, setAuthScreen] = useState(() =>
    normalizePath(window.location.pathname) === '/reset-password' ? 'resetPassword' : 'login'
  ); // 'login' | 'resetPassword'
  const [currentView, setCurrentView] = useState(() => PATH_TO_VIEW[normalizePath(window.location.pathname)] || 'leads');
  const [leadsSubTab, setLeadsSubTab] = useState('data');
  const [leadsStageTab, setLeadsStageTab] = useState('ALL');
  const [theme, setTheme] = useState(() => localStorage.getItem('tourmove_theme') || 'light');
  const [leads, setLeads] = useState([]);
  const [projects, setProjects] = useState([]);
  const [groups, setGroups] = useState([]);
  const [channels, setChannels] = useState([]);
  const [owners, setOwners] = useState([]);
  const [cancellationReasons, setCancellationReasons] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [pendingDuplicates, setPendingDuplicates] = useState([]);
  
  // Search & Modals
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLead, setSelectedLead] = useState(null);
  const [editingLead, setEditingLead] = useState(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [filterDuplicatesOnly, setFilterDuplicatesOnly] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Apply theme to document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('tourmove_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // Load Initial Data only when authenticated
  const loadData = async () => {
    if (!CRM_API.getCurrentUser()) return;
    try {
      const sessionUser = CRM_API.getCurrentUser();
      const roleNum = Number(sessionUser?.role);
      const canViewDuplicates = roleNum === ROLES.Admin || roleNum === ROLES.TeamLeader;
      const isAdminRole = roleNum === ROLES.Admin;

      const [l, p, g, c, e, o, cr, dups] = await Promise.all([
        isAdminRole
          ? CRM_API.getLeads()
          : CRM_API.getLeadsPaged(1, 100).then((res) => res.items || []),
        CRM_API.getProjects(),
        CRM_API.getGroups(),
        CRM_API.getChannels(),
        CRM_API.getEmployees(),
        CRM_API.getOwners(),
        CRM_API.getCancellationReasons(),
        canViewDuplicates ? CRM_API.getPendingDuplicates().catch(() => []) : Promise.resolve([]),
      ]);
      setLeads(l);
      setProjects(p);
      setGroups(g);
      setChannels(c);
      setEmployees(e);
      setOwners(o);
      setCancellationReasons(cr);
      setPendingDuplicates(dups || []);
    } catch (err) {
      if (err.message?.includes('غير مصرح')) {
        CRM_API.logout();
        setCurrentUser(null);
      }
    }
  };

  useEffect(() => {
    const onUnauthorized = () => {
      CRM_API.logout();
      setCurrentUser(null);
    };
    window.addEventListener('crm-unauthorized', onUnauthorized);
    return () => window.removeEventListener('crm-unauthorized', onUnauthorized);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const nextPath = normalizePath(window.location.pathname);
      setPathname(nextPath);
      if (PATH_TO_VIEW[nextPath]) {
        setCurrentView(PATH_TO_VIEW[nextPath]);
      }
      setAuthScreen(nextPath === '/reset-password' ? 'resetPassword' : 'login');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateToPath = (path, replace = false) => {
    const nextPath = normalizePath(path);
    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState({}, '', nextPath);
      } else {
        window.history.pushState({}, '', nextPath);
      }
    }
    setPathname(nextPath);
    if (PATH_TO_VIEW[nextPath]) {
      setCurrentView(PATH_TO_VIEW[nextPath]);
    }
    setAuthScreen(nextPath === '/reset-password' ? 'resetPassword' : 'login');
  };

  const navigateToView = (view, replace = false) => {
    const targetPath = VIEW_TO_PATH[view] || '/';
    if (window.location.pathname !== targetPath) {
      if (replace) {
        window.history.replaceState({}, '', targetPath);
      } else {
        window.history.pushState({}, '', targetPath);
      }
    }
    setPathname(targetPath);
    setCurrentView(view);
  };

  useEffect(() => {
    if (currentUser) {
      loadData();
    }
  }, [currentUser]);

  // Role-based visibility
  const userRole = Number(currentUser?.role);
  const isAdmin = userRole === ROLES.Admin;
  const isTeamLeader = userRole === ROLES.TeamLeader;
  const isSalesRep = userRole === ROLES.SalesRep;
  const isMarketer = userRole === ROLES.Marketer;

  const canAccessCurrentView =
    currentView === 'dashboard' ||
    currentView === 'leads' ||
    currentView === 'resetPassword' ||
    (currentView === 'projects' && isAdmin) ||
    (currentView === 'channels' && (isAdmin || isMarketer)) ||
    (currentView === 'owners' && isAdmin) ||
    (currentView === 'cancellationReasons' && isAdmin) ||
    (currentView === 'analytics' && (isAdmin || isTeamLeader || isMarketer)) ||
    (currentView === 'team' && (isAdmin || isTeamLeader)) ||
    (currentView === 'signup' && isAdmin) ||
    (currentView === 'settings' && isAdmin);

  useEffect(() => {
    if (!currentUser) return;
    if (pathname === '/login' || (PATH_TO_VIEW[pathname] && !canAccessCurrentView)) {
      window.history.replaceState({}, '', '/');
      setPathname('/');
      setCurrentView('leads');
    }
  }, [currentUser, pathname, canAccessCurrentView]);

  const visibleGroups = isTeamLeader
    ? groups.filter(g => (g.teamLeadersIds || []).includes(currentUser.id))
    : isSalesRep
    ? groups.filter(g => (g.employeesIds || []).includes(currentUser.id))
    : groups;

  const visibleGroupIds = visibleGroups.map(g => g.id);

  const visibleProjects = (isTeamLeader || isSalesRep)
    ? projects.filter(p => visibleGroupIds.includes(p.groupId))
    : projects;

  const visibleProjectIds = visibleProjects.map(p => p.id);

  const teamSalesIds = isTeamLeader
    ? Array.from(new Set(visibleGroups.flatMap(g => g.employeesIds || [])))
    : [];

  const visibleEmployees = isTeamLeader
    ? employees.filter(e => e.id === currentUser.id || teamSalesIds.includes(e.id))
    : isSalesRep
    ? employees.filter(e => e.id === currentUser.id)
    : employees;

  const campaignChannelIds = channels.filter(c => c.isCampaign).map(c => c.id);

  // Marketer sees ONLY Campaign channels; others see all channels (SalesRep cannot select Campaign on create)
  const visibleChannels = isMarketer
    ? channels.filter(c => c.isCampaign)
    : channels;

  const isDuplicateVisibleToUser = (lead) => {
    if (!lead.isDuplicated) return false;
    if (isAdmin) return true;
    if (isTeamLeader) {
      if (lead.duplicateAttemptedByRole === 'Marketer') return false;
      return (
        teamSalesIds.includes(lead.duplicateAttemptedById) ||
        teamSalesIds.includes(lead.employeeId) ||
        visibleProjectIds.includes(lead.projectId)
      );
    }
    return false;
  };

  const roleFilteredLeads = leads
    .filter(lead => {
      if (isAdmin) return true;
      if (isTeamLeader) {
        return (
          lead.employeeId === currentUser.id ||
          teamSalesIds.includes(lead.employeeId) ||
          visibleProjectIds.includes(lead.projectId)
        );
      }
      if (isSalesRep) {
        return lead.employeeId === currentUser.id;
      }
      if (isMarketer) {
        return campaignChannelIds.includes(lead.channelId);
      }
      return true;
    })
    .map(lead => ({
      ...lead,
      isDuplicated: isDuplicateVisibleToUser(lead),
    }));

  // Channels available when creating a lead (SalesRep: non-campaign only, Marketer: campaign only)
  const creatableChannels = isSalesRep
    ? channels.filter(c => !c.isCampaign)
    : isMarketer
    ? channels.filter(c => c.isCampaign)
    : channels;

  // Duplicate leads count (from Pending Duplicates queue for Admin & TeamLeader)
  const duplicateCount = pendingDuplicates.length;

  const handleReviewDuplicate = async (duplicateId, action, newSalesRepId, channelId = null) => {
    try {
      await CRM_API.reviewDuplicate(duplicateId, action, newSalesRepId, channelId);
      await loadData();
    } catch (err) {
      await loadData();
      setToastMessage(err?.message || 'حدث خطأ أثناء معالجة طلب التكرار');
      setTimeout(() => setToastMessage(''), 5000);
    }
  };

  const handleDeleteDuplicate = async (duplicateId) => {
    if (!window.confirm('هل أنت متأكد من حذف طلب التكرار هذا؟')) return;
    try {
      await CRM_API.deleteDuplicate(duplicateId);
      await loadData();
    } catch (err) {
      await loadData();
      setToastMessage(err?.message || 'حدث خطأ أثناء حذف طلب التكرار');
      setTimeout(() => setToastMessage(''), 5000);
    }
  };

  const handleChangeDuplicateChannel = async (leadId, newChannelId) => {
    try {
      await CRM_API.updateLead(leadId, { channelId: Number(newChannelId) });
      await loadData();
      setToastMessage('تم تغيير قناة العميل بنجاح');
      setTimeout(() => setToastMessage(''), 3000);
    } catch (err) {
      setToastMessage(err?.message || 'حدث خطأ أثناء تغيير القناة');
      setTimeout(() => setToastMessage(''), 5000);
    }
  };

  // Filter leads by search query if any
  const displayedLeads = roleFilteredLeads.filter(lead => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    const matchName = lead.name?.toLowerCase().includes(q);
    const matchPhone = lead.phoneNumber?.includes(q);
    const matchProject = lead.projectName?.toLowerCase().includes(q);
    return matchName || matchPhone || matchProject;
  });

  // Handlers
  const handleCreateLead = async (leadData) => {
    try {
      const created = await CRM_API.createLead(leadData);
      await loadData();
      setSelectedLead(created); // open details for the newly created lead
    } catch (err) {
      await loadData();
      const msg = err?.message || '';
      if (msg.includes('مراجعة') || msg.includes('تكرار')) {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(''), 5000);
      }
      throw err;
    }
  };

  const handleUpdateStatus = async (leadId, newStatus, reasonId = null, reasonText = '') => {
    await CRM_API.updateLeadStatus(leadId, newStatus, reasonId, reasonText);
    await loadData();
    if (selectedLead && selectedLead.id === leadId) {
      const updated = await CRM_API.getLeadById(leadId);
      setSelectedLead(updated);
    }
  };

  const handleAssignEmployee = async (leadId, employeeId) => {
    await CRM_API.assignLead(leadId, employeeId);
    await loadData();
    if (selectedLead && selectedLead.id === leadId) {
      const updated = await CRM_API.getLeadById(leadId);
      setSelectedLead(updated);
    }
  };

  const handleAddComment = async (leadId, comment, author) => {
    await CRM_API.addComment(leadId, comment, author);
    await loadData();
    if (selectedLead && selectedLead.id === leadId) {
      const updated = await CRM_API.getLeadById(leadId);
      setSelectedLead(updated);
    }
  };

  const handleUpdateLead = async (leadId, updateData) => {
    await CRM_API.updateLead(leadId, updateData);
    await loadData();
    if (selectedLead && selectedLead.id === leadId) {
      const updated = await CRM_API.getLeadById(leadId);
      setSelectedLead(updated);
    }
  };

  const handleDeleteLead = async (leadId) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا العميل؟')) return;
    await CRM_API.deleteLead(leadId);
    await loadData();
    if (selectedLead && selectedLead.id === leadId) {
      setSelectedLead(null);
    }
  };

  const handleRequestCancellation = (lead) => {
    setSelectedLead(lead);
  };

  const handleFilterProject = (projectId) => {
    navigateToView('leads');
  };

  const handleLogout = () => {
    CRM_API.logout();
    setCurrentUser(null);
    navigateToPath('/login');
  };

  const isKnownPath = pathname === '/login' || Boolean(PATH_TO_VIEW[pathname]);

  if (!isKnownPath) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-app)',
        padding: '24px',
        direction: 'rtl',
      }}>
        <div style={{
          maxWidth: '460px',
          width: '100%',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-xl)',
          padding: '36px 28px',
          textAlign: 'center',
          boxShadow: 'var(--shadow-lg)',
        }}>
          <div style={{
            fontSize: '3.2rem',
            fontWeight: 900,
            color: 'var(--primary)',
            lineHeight: 1,
            marginBottom: '12px',
          }}>
            404
          </div>
          <h2 style={{ margin: '0 0 8px', fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            الصفحة غير موجودة
          </h2>
          <p style={{ margin: '0 0 22px', fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
            المسار <code dir="ltr" style={{ padding: '2px 6px', borderRadius: '4px', background: 'var(--bg-app)' }}>{pathname}</code> غير موجود في النظام.
          </p>
          <button
            className="btn-primary"
            onClick={() => navigateToPath(currentUser ? '/' : '/login', true)}
            style={{ padding: '10px 24px', fontWeight: 700 }}
          >
            {currentUser ? 'العودة إلى الرئيسية' : 'الذهاب لتسجيل الدخول'}
          </button>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    if (authScreen === 'resetPassword') {
      return (
        <ResetPasswordView
          currentUser={null}
          onBack={() => navigateToPath('/login')}
        />
      );
    }
    return (
      <LoginView
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          navigateToView('leads', true);
        }}
        onOpenResetPassword={() => navigateToPath('/reset-password')}
      />
    );
  }

  const effectiveView = canAccessCurrentView ? currentView : 'leads';

  return (
    <div className="app-container">
      {mobileMenuOpen && (
        <div
          className="crm-sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <Sidebar 
        currentView={effectiveView} 
        setCurrentView={navigateToView} 
        duplicateCount={duplicateCount}
        currentUser={currentUser}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <main className="main-content">
        {/* Top Navbar */}
        <Navbar 
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onOpenCreateModal={() => setIsCreateModalOpen(true)}
          theme={theme}
          toggleTheme={toggleTheme}
          duplicateCount={duplicateCount}
          currentUser={currentUser}
          onLogout={handleLogout}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          hideOnMobileLeads={effectiveView === 'leads' || effectiveView === 'dashboard'}
        />

        {/* Dynamic Content Body */}
        <div className="content-body">
          {/* Header Title & Breadcrumb (hidden on mobile Leads/Dashboard views since mobile has its own native header) */}
          <div className={(effectiveView === 'leads' || effectiveView === 'dashboard') ? 'desktop-only' : 'mobile-page-pad'} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: currentView === 'leads' ? '12px' : '22px' }}>
            <div>
              <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                {currentView === 'dashboard' && 'لوحة المؤشرات العامة'}
                {currentView === 'leads' && 'العملاء (Leads)'}
                {currentView === 'analytics' && 'التقارير والتحليلات'}
                {currentView === 'projects' && 'المشاريع والمجموعات'}
                {currentView === 'channels' && 'إدارة القنوات (Channels)'}
                {currentView === 'owners' && 'إدارة الملاك (Owners)'}
                {currentView === 'cancellationReasons' && 'أسباب الإلغاء (Cancellation Reasons)'}
                {currentView === 'team' && 'فريق العمل'}
                {currentView === 'signup' && 'إنشاء حساب موظف (Sign Up)'}
                {currentView === 'resetPassword' && 'إعادة تعيين كلمة المرور'}
                {currentView === 'settings' && 'إعدادات النظام والـ API'}
              </h1>
            </div>

            {/* Quick Action Button */}
            {currentView === 'leads' && (
              <button
                className="btn btn-primary"
                onClick={() => setIsCreateModalOpen(true)}
                style={{ borderRadius: '8px', padding: '9px 18px', fontWeight: 700 }}
              >
                + إضافة عميل
              </button>
            )}
          </div>

          {/* Sub-tabs for Leads view (Data | Analytics) */}
          {currentView === 'leads' && (
            <div className="desktop-only" style={{
              display: 'flex',
              gap: '24px',
              borderBottom: '1px solid var(--border-color)',
              marginBottom: '18px'
            }}>
              <button
                onClick={() => setLeadsSubTab('data')}
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom: leadsSubTab === 'data' ? '2px solid var(--primary)' : '2px solid transparent',
                  padding: '8px 4px',
                  fontFamily: 'inherit',
                  fontSize: '0.88rem',
                  fontWeight: leadsSubTab === 'data' ? 700 : 500,
                  color: leadsSubTab === 'data' ? 'var(--primary)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                }}
              >
                البيانات (Data)
              </button>
              <button
                onClick={() => setLeadsSubTab('analytics')}
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom: leadsSubTab === 'analytics' ? '2px solid var(--primary)' : '2px solid transparent',
                  padding: '8px 4px',
                  fontFamily: 'inherit',
                  fontSize: '0.88rem',
                  fontWeight: leadsSubTab === 'analytics' ? 700 : 500,
                  color: leadsSubTab === 'analytics' ? 'var(--primary)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                }}
              >
                التحليلات (Analytics)
              </button>
            </div>
          )}

          {/* KPI Summary Cards */}
          {currentView === 'dashboard' && (
            <StatsCards
              leads={displayedLeads}
              currentUser={currentUser}
              duplicateCount={duplicateCount}
              theme={theme}
              toggleTheme={toggleTheme}
              onSelectStage={(stageTab) => {
                setLeadsStageTab(stageTab);
                setFilterDuplicatesOnly(stageTab === 'DUPLICATED');
                setLeadsSubTab('data');
                navigateToView('leads');
              }}
            />
          )}

          {/* View Components */}

          {currentView === 'leads' && (
            leadsSubTab === 'analytics' ? (
              <AnalyticsView
                leads={roleFilteredLeads}
                projects={visibleProjects}
                channels={visibleChannels}
                employees={visibleEmployees}
              />
            ) : (
              <LeadsTable
                leads={displayedLeads}
                projects={visibleProjects}
                channels={visibleChannels}
                employees={visibleEmployees}
                onSelectLead={setSelectedLead}
                onEditLead={(lead) => setEditingLead(lead)}
                onDeleteLead={isAdmin ? handleDeleteLead : null}
                onAssignEmployee={handleAssignEmployee}
                onUpdateStatus={handleUpdateStatus}
                onOpenCreateModal={() => setIsCreateModalOpen(true)}
                pendingDuplicates={pendingDuplicates}
                onReviewDuplicate={(isAdmin || isTeamLeader) ? handleReviewDuplicate : null}
                onDeleteDuplicate={isAdmin ? handleDeleteDuplicate : null}
                onChangeDuplicateChannel={(isAdmin || isTeamLeader) ? handleChangeDuplicateChannel : null}
                filterDuplicatesOnly={filterDuplicatesOnly}
                setFilterDuplicatesOnly={setFilterDuplicatesOnly}
                activeStageTab={leadsStageTab}
                onStageTabChange={setLeadsStageTab}
              />
            )
          )}

          {currentView === 'dashboard' && (
            <div className="desktop-only">
              <LeadsTable
                leads={displayedLeads}
                projects={visibleProjects}
                channels={visibleChannels}
                employees={visibleEmployees}
                onSelectLead={setSelectedLead}
                onEditLead={(lead) => setEditingLead(lead)}
                onDeleteLead={isAdmin ? handleDeleteLead : null}
                onAssignEmployee={handleAssignEmployee}
                onUpdateStatus={handleUpdateStatus}
                filterDuplicatesOnly={filterDuplicatesOnly}
                setFilterDuplicatesOnly={setFilterDuplicatesOnly}
              />
            </div>
          )}

          {currentView === 'analytics' && (
            <AnalyticsView
              leads={roleFilteredLeads}
              projects={visibleProjects}
              channels={visibleChannels}
              employees={visibleEmployees}
            />
          )}

          {currentView === 'projects' && (
            <ProjectsView
              projects={visibleProjects}
              groups={visibleGroups}
              employees={visibleEmployees}
              leads={roleFilteredLeads}
              currentUser={currentUser}
              onFilterProject={handleFilterProject}
              onCreateGroup={async (data) => {
                await CRM_API.createGroup(data);
                await loadData();
              }}
              onUpdateGroup={async (id, data) => {
                await CRM_API.updateGroup(id, data);
                await loadData();
              }}
              onDeleteGroup={async (id) => {
                await CRM_API.deleteGroup(id);
                await loadData();
              }}
              onCreateProject={async (data) => {
                await CRM_API.createProject(data);
                await loadData();
              }}
              onUpdateProject={async (id, data) => {
                await CRM_API.updateProject(id, data);
                await loadData();
              }}
              onDeleteProject={async (id) => {
                await CRM_API.deleteProject(id);
                await loadData();
              }}
              onAssignProjectToGroup={async (groupId, projectId) => {
                await CRM_API.assignProjectToGroup(groupId, projectId);
                await loadData();
              }}
              onAssignTeamLeadersToGroup={async (groupId, teamLeaderIds) => {
                await CRM_API.assignTeamLeadersToGroup(groupId, teamLeaderIds);
                await loadData();
              }}
              onRemoveTeamLeaderFromGroup={async (groupId, teamLeaderId) => {
                await CRM_API.removeTeamLeaderFromGroup(groupId, teamLeaderId);
                await loadData();
              }}
              onAssignSalesRepsToGroup={async (groupId, salesRepIds) => {
                await CRM_API.assignSalesRepsToGroup(groupId, salesRepIds);
                await loadData();
              }}
              onRemoveSalesRepFromGroup={async (groupId, salesRepId) => {
                await CRM_API.removeSalesRepFromGroup(groupId, salesRepId);
                await loadData();
              }}
            />
          )}

          {currentView === 'channels' && (
            <ChannelsView
              channels={visibleChannels}
              leads={roleFilteredLeads}
              currentUser={currentUser}
              onCreateChannel={async (data) => {
                await CRM_API.createChannel(data);
                await loadData();
              }}
              onUpdateChannel={async (id, data) => {
                await CRM_API.updateChannel(id, data);
                await loadData();
              }}
              onDeleteChannel={async (id) => {
                await CRM_API.deleteChannel(id);
                await loadData();
              }}
            />
          )}

          {currentView === 'owners' && (
            <OwnersView
              owners={owners}
              employees={employees}
              currentUser={currentUser}
              onCreateOwner={async (data) => {
                await CRM_API.createOwner(data);
                await loadData();
              }}
              onUpdateOwner={async (id, data) => {
                await CRM_API.updateOwner(id, data);
                await loadData();
              }}
              onDeleteOwner={async (id) => {
                await CRM_API.deleteOwner(id);
                await loadData();
              }}
            />
          )}

          {currentView === 'cancellationReasons' && (
            <CancellationReasonsView
              reasons={cancellationReasons}
              currentUser={currentUser}
              onCreateReason={async (data) => {
                await CRM_API.createCancellationReason(data);
                await loadData();
              }}
              onUpdateReason={async (id, data) => {
                await CRM_API.updateCancellationReason(id, data);
                await loadData();
              }}
              onDeleteReason={async (id) => {
                await CRM_API.deleteCancellationReason(id);
                await loadData();
              }}
            />
          )}

          {currentView === 'team' && (
            <TeamView
              employees={visibleEmployees}
              groups={visibleGroups}
              leads={roleFilteredLeads}
              currentUser={currentUser}
              onOpenSignup={() => navigateToView('signup')}
              onUpdateEmployee={async (id, data) => {
                await CRM_API.updateEmployee(id, data);
                await loadData();
              }}
              onDeleteEmployee={async (id) => {
                await CRM_API.deleteEmployee(id);
                await loadData();
              }}
            />
          )}

          {currentView === 'signup' && (
            <SignupView
              currentUser={currentUser}
              onUserCreated={loadData}
            />
          )}

          {currentView === 'resetPassword' && (
            <ResetPasswordView
              currentUser={currentUser}
              onBack={() => navigateToView('leads')}
            />
          )}

          {currentView === 'settings' && (
            <SettingsView
              onDataReset={loadData}
            />
          )}
        </div>
      </main>

      {/* Create Lead Modal */}
      {isCreateModalOpen && (
        <CreateLeadModal
          projects={visibleProjects}
          channels={creatableChannels}
          employees={visibleEmployees}
          existingLeads={leads}
          currentUser={currentUser}
          onClose={() => setIsCreateModalOpen(false)}
          onCreate={handleCreateLead}
        />
      )}

      {/* Edit Lead Modal */}
      {editingLead && (
        <EditLeadModal
          lead={editingLead}
          projects={visibleProjects}
          channels={visibleChannels}
          employees={visibleEmployees}
          currentUser={currentUser}
          onClose={() => setEditingLead(null)}
          onSave={handleUpdateLead}
          onUpdateStatus={handleUpdateStatus}
        />
      )}

      {/* Lead Details Modal */}
      {selectedLead && (
        <LeadDetailsModal
          lead={selectedLead}
          projects={projects}
          channels={channels}
          employees={employees}
          onClose={() => setSelectedLead(null)}
          onEditLead={(lead) => {
            setSelectedLead(null);
            setEditingLead(lead);
          }}
          onUpdateStatus={handleUpdateStatus}
          onAssignEmployee={handleAssignEmployee}
          onAddComment={handleAddComment}
          onUpdateLead={handleUpdateLead}
        />
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: '#fef3c7',
            color: '#92400e',
            border: '1px solid #f59e0b',
            padding: '12px 20px',
            borderRadius: '12px',
            boxShadow: '0 10px 25px rgba(15, 23, 42, 0.18)',
            zIndex: 2500,
            fontWeight: 700,
            fontSize: '0.88rem',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            maxWidth: '92vw',
          }}
        >
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage('')}
            style={{ background: 'none', border: 'none', color: '#92400e', cursor: 'pointer', fontWeight: 800 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav">
        <button
          type="button"
          onClick={() => { navigateToView('dashboard'); setMobileMenuOpen(false); }}
          style={{
            background: 'none',
            border: 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '3px',
            color: effectiveView === 'dashboard' ? 'var(--primary)' : 'var(--text-muted)',
            fontFamily: 'inherit',
            fontSize: '0.7rem',
            fontWeight: effectiveView === 'dashboard' ? 800 : 500,
            cursor: 'pointer',
          }}
        >
          <Home size={20} />
          <span>الرئيسية</span>
        </button>

        <button
          type="button"
          onClick={() => { navigateToView('leads'); setMobileMenuOpen(false); }}
          style={{
            background: 'none',
            border: 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '3px',
            color: effectiveView === 'leads' ? 'var(--primary)' : 'var(--text-muted)',
            fontFamily: 'inherit',
            fontSize: '0.7rem',
            fontWeight: effectiveView === 'leads' ? 800 : 500,
            cursor: 'pointer',
          }}
        >
          <Users size={20} />
          <span>العملاء</span>
        </button>

        {(isAdmin || isMarketer || isTeamLeader) && (
          <button
            type="button"
            onClick={() => {
              navigateToView(isAdmin ? 'projects' : isMarketer ? 'channels' : 'analytics');
              setMobileMenuOpen(false);
            }}
            style={{
              background: 'none',
              border: 'none',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '3px',
              color: (effectiveView === 'projects' || effectiveView === 'channels' || effectiveView === 'analytics') ? 'var(--primary)' : 'var(--text-muted)',
              fontFamily: 'inherit',
              fontSize: '0.7rem',
              fontWeight: (effectiveView === 'projects' || effectiveView === 'channels' || effectiveView === 'analytics') ? 800 : 500,
              cursor: 'pointer',
            }}
          >
            {isAdmin ? <Building2 size={20} /> : isMarketer ? <Share2 size={20} /> : <BarChart3 size={20} />}
            <span>{isAdmin ? 'المشاريع' : isMarketer ? 'القنوات' : 'التقارير'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          style={{
            background: 'none',
            border: 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '3px',
            color: mobileMenuOpen ? 'var(--primary)' : 'var(--text-muted)',
            fontFamily: 'inherit',
            fontSize: '0.7rem',
            fontWeight: mobileMenuOpen ? 800 : 500,
            cursor: 'pointer',
          }}
        >
          <MoreHorizontal size={20} />
          <span>المزيد</span>
        </button>
      </nav>
    </div>
  );
}
