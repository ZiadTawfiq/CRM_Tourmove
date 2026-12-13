import React, { useState, useMemo, useEffect } from 'react';
import {
  Smartphone,
  Users,
  Building2,
  BarChart3,
  Share2,
  Phone,
  MessageCircle,
  Plus,
  Search,
  ArrowRight,
  Pencil,
  Trash2,
  RefreshCw,
  Send,
  X,
  Megaphone,
  Layers,
  Sparkles,
  User,
} from 'lucide-react';
import {
  STATUS,
  STATUS_META,
  TYPE_LEAD,
  TYPE_LEAD_META,
  ROLES,
  ROLE_LABELS,
  CANCELLATION_REASONS,
} from '../types/crmConstants';
import { CRM_API } from '../services/api';
import { buildTimelineEvents } from '../utils/timeline';

const formatTime12 = (dateVal) => {
  if (!dateVal) return '';
  return new Date(dateVal).toLocaleString('en-GB', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
};

const formatClock12 = (dateVal) => {
  if (!dateVal) return '';
  return new Date(dateVal).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
};

const formatBudget = (val) => {
  if (!val) return 'غير محددة';
  return `${Number(val).toLocaleString()} ج.م`;
};

export default function MobileSimulatorView({
  leads = [],
  projects = [],
  channels = [],
  creatableChannels = [],
  employees = [],
  groups = [],
  currentUser,
  onCreateLead,
  onUpdateLead,
  onUpdateStatus,
  onAddComment,
  onDeleteLead,
  duplicateCount = 0,
}) {
  const userRole = Number(currentUser?.role);
  const isAdmin = userRole === ROLES.Admin;
  const isTeamLeader = userRole === ROLES.TeamLeader;
  const isSalesRep = userRole === ROLES.SalesRep;
  const isMarketer = userRole === ROLES.Marketer;

  const [activeTab, setActiveTab] = useState('leads'); // leads | projects | channels | analytics
  const [stageFilter, setStageFilter] = useState('ALL'); // ALL | Fresh | FollowUp | ... | DUPLICATED
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLeadId, setSelectedLeadId] = useState(null);
  const [leadDetailTab, setLeadDetailTab] = useState('info'); // info | comments | timeline
  const [commentInput, setCommentInput] = useState('');

  // Create / Edit modal state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [formError, setFormError] = useState('');
  const [formSubmitting, setFormSubmitting] = useState(false);

  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formProject, setFormProject] = useState('');
  const [formChannel, setFormChannel] = useState('');
  const [formType, setFormType] = useState(TYPE_LEAD.Rent);
  const [formBudget, setFormBudget] = useState('');
  const [formEmployee, setFormEmployee] = useState('');

  // Quick Status + Comment modal state
  const [statusTarget, setStatusTarget] = useState(null);
  const [nextStatus, setNextStatus] = useState(STATUS.FreshLead);
  const [cancelReasonId, setCancelReasonId] = useState(CANCELLATION_REASONS[0]?.id || 1);
  const [statusComment, setStatusComment] = useState('');
  const [statusSaving, setStatusSaving] = useState(false);

  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) || null,
    [leads, selectedLeadId]
  );

  // Role-based bottom navigation matching Web Sidebar
  const navTabs = [
    { id: 'leads', label: 'العملاء', icon: Users, badge: duplicateCount > 0 ? duplicateCount : null },
    ...(isAdmin
      ? [{ id: 'projects', label: 'المشاريع', icon: Building2 }]
      : []),
    ...(isAdmin || isMarketer
      ? [{ id: 'channels', label: 'القنوات', icon: Share2 }]
      : []),
    ...(isAdmin || isTeamLeader || isMarketer
      ? [{ id: 'analytics', label: 'التقارير', icon: BarChart3 }]
      : []),
  ];

  const effectiveTab = navTabs.some((t) => t.id === activeTab) ? activeTab : 'leads';

  const stageTabs = [
    { id: 'ALL', label: `الكل (${leads.length})` },
    { id: STATUS.FreshLead, label: 'جديد' },
    { id: STATUS.FollowUp, label: 'متابعة' },
    { id: STATUS.Orientation, label: 'معاينة' },
    { id: STATUS.Reservation, label: 'حجز' },
    { id: STATUS.Cancellation, label: 'ملغي' },
    { id: 'DUPLICATED', label: `مكرر (${duplicateCount})` },
  ];

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      if (stageFilter === 'DUPLICATED' && !l.isDuplicated) return false;
      if (stageFilter !== 'ALL' && stageFilter !== 'DUPLICATED' && Number(l.status) !== Number(stageFilter)) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        (l.name || '').toLowerCase().includes(q) ||
        (l.phoneNumber || '').toLowerCase().includes(q) ||
        (l.projectName || '').toLowerCase().includes(q) ||
        (l.employeeName || '').toLowerCase().includes(q)
      );
    });
  }, [leads, stageFilter, searchQuery]);

  const openAddModal = () => {
    setEditingLead(null);
    setFormName('');
    setFormPhone('');
    setFormProject(projects[0]?.id || '');
    setFormChannel(creatableChannels[0]?.id || '');
    setFormType(TYPE_LEAD.Rent);
    setFormBudget('');
    setFormEmployee(isSalesRep ? currentUser?.id || '' : '');
    setFormError('');
    setIsAddOpen(true);
  };

  const openEditModal = (lead) => {
    setEditingLead(lead);
    setFormName(lead.name || '');
    setFormPhone(lead.phoneNumber || '');
    setFormProject(lead.projectId || projects[0]?.id || '');
    setFormChannel(lead.channelId || channels[0]?.id || '');
    setFormType(Number(lead.typeLead ?? TYPE_LEAD.Sale));
    setFormBudget(lead.budget ?? '');
    setFormEmployee(lead.employeeId || '');
    setFormError('');
    setIsAddOpen(true);
  };

  const handleSaveForm = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!formName.trim()) return setFormError('يرجى إدخال اسم العميل');
    if (!formPhone.trim()) return setFormError('يرجى إدخال رقم الهاتف');
    if (!formProject) return setFormError('يرجى اختيار المشروع');
    if (!formChannel) return setFormError('يرجى اختيار القناة');
    if (!editingLead && !isSalesRep && !isMarketer && !formEmployee) {
      return setFormError('يرجى إسناد العميل لمسؤول مبيعات');
    }

    const resolvedEmployeeId = isSalesRep
      ? currentUser?.id || ''
      : isMarketer && !editingLead
      ? formEmployee || currentUser?.id || ''
      : formEmployee || null;

    try {
      setFormSubmitting(true);
      if (editingLead) {
        await onUpdateLead(editingLead.id, {
          name: formName.trim(),
          phoneNumber: formPhone.trim(),
          projectId: Number(formProject),
          channelId: Number(formChannel),
          employeeId: resolvedEmployeeId,
          budget: formBudget === '' ? null : Number(formBudget),
          typeLead: Number(formType),
        });
      } else {
        await onCreateLead({
          name: formName.trim(),
          phoneNumber: formPhone.trim(),
          projectId: Number(formProject),
          channelId: Number(formChannel),
          employeeId: resolvedEmployeeId,
          budget: formBudget === '' ? null : Number(formBudget),
          typeLead: Number(formType),
          status: STATUS.FreshLead,
        });
      }
      setIsAddOpen(false);
      setEditingLead(null);
    } catch (err) {
      const msg = err?.message || 'حدث خطأ أثناء الحفظ';
      if (msg.includes('مراجعة') || msg.includes('تكرار')) {
        setIsAddOpen(false);
        setEditingLead(null);
        return;
      }
      setFormError(msg);
    } finally {
      setFormSubmitting(false);
    }
  };

  const openStatusModal = (lead) => {
    setStatusTarget(lead);
    setNextStatus(Number(lead.status ?? STATUS.FreshLead));
    setCancelReasonId(CANCELLATION_REASONS[0]?.id || 1);
    setStatusComment('');
  };

  const handleConfirmStatus = async (e) => {
    e.preventDefault();
    if (!statusTarget || !onUpdateStatus) return;
    try {
      setStatusSaving(true);
      const isCancel = Number(nextStatus) === STATUS.Cancellation;
      const reasonObj = isCancel
        ? CANCELLATION_REASONS.find((r) => r.id === Number(cancelReasonId))
        : null;
      const note = isCancel
        ? statusComment.trim()
          ? `${reasonObj?.reason || ''} — ${statusComment.trim()}`
          : reasonObj?.reason || ''
        : statusComment.trim();

      await onUpdateStatus(
        statusTarget.id,
        Number(nextStatus),
        isCancel ? Number(cancelReasonId) : null,
        note
      );
      setStatusTarget(null);
    } finally {
      setStatusSaving(false);
    }
  };

  const [selectedLeadHistory, setSelectedLeadHistory] = useState([]);

  useEffect(() => {
    let active = true;
    if (!selectedLead?.id) {
      setSelectedLeadHistory([]);
      return;
    }
    CRM_API.getLeadHistory(selectedLead.id)
      .then((items) => {
        if (active) setSelectedLeadHistory(items || []);
      })
      .catch(() => {
        if (active) setSelectedLeadHistory([]);
      });
    return () => { active = false; };
  }, [selectedLead?.id, selectedLead?.status, selectedLead?.employeeId, selectedLead?.updated, selectedLead?.assigned]);

  const timelineEvents = useMemo(() => {
    return buildTimelineEvents(selectedLead, selectedLeadHistory);
  }, [selectedLead, selectedLeadHistory]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '16px 24px 32px', minHeight: '85vh' }}>
      {/* Simulation Header */}
      <div style={{ textAlign: 'center', marginBottom: '18px' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 14px',
            background: 'var(--primary-light)',
            color: 'var(--primary)',
            borderRadius: '999px',
            fontWeight: 700,
            fontSize: '0.8rem',
            marginBottom: '6px',
          }}
        >
          <Smartphone size={15} />
          <span>تطبيق الجوال التفاعلي — Tourmove CRM Mobile</span>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', margin: 0 }}>
          نفس ألوان وتصميمات وصلاحيات نظام الويب ({ROLE_LABELS[userRole] || 'User'})
        </p>
      </div>

      {/* Phone Mockup Frame */}
      <div
        style={{
          width: '396px',
          maxWidth: '96vw',
          height: '790px',
          background: '#0f172a',
          borderRadius: '44px',
          padding: '11px',
          boxShadow: '0 24px 56px -12px rgba(15, 23, 42, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.14)',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Dynamic Island */}
        <div
          style={{
            position: 'absolute',
            top: '20px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '104px',
            height: '24px',
            background: '#020617',
            borderRadius: '20px',
            zIndex: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 10px',
          }}
        >
          <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#1e293b' }} />
          <div style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#172554', border: '1px solid #3b82f6' }} />
        </div>

        {/* Mobile Screen */}
        <div
          style={{
            flex: 1,
            background: 'var(--bg-app)',
            borderRadius: '34px',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            position: 'relative',
            direction: 'rtl',
            color: 'var(--text-primary)',
          }}
        >
          {/* App Top Bar matching Sidebar/Navbar dark header */}
          <div
            style={{
              padding: '44px 16px 14px',
              background: 'var(--sidebar-bg, #161c2d)',
              color: '#ffffff',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexShrink: 0,
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '1rem', fontWeight: 800 }}>Tourmove</span>
                <span
                  style={{
                    fontSize: '0.65rem',
                    fontWeight: 700,
                    padding: '2px 7px',
                    borderRadius: '6px',
                    background: 'var(--primary)',
                    color: '#fff',
                  }}
                >
                  CRM
                </span>
              </div>
              <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '2px' }}>
                {currentUser?.fullName} • {ROLE_LABELS[userRole] || 'User'}
              </div>
            </div>

            {effectiveTab === 'leads' && (
              <button
                onClick={openAddModal}
                style={{
                  background: 'var(--primary-gradient)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '7px 11px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontFamily: 'inherit',
                }}
              >
                <Plus size={14} />
                <span>إضافة</span>
              </button>
            )}
          </div>

          {/* Scrollable Body */}
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '12px' }}>
            {/* TAB: LEADS */}
            {effectiveTab === 'leads' && (
              <div>
                {/* Search */}
                <div style={{ position: 'relative', marginBottom: '10px' }}>
                  <Search
                    size={15}
                    style={{
                      position: 'absolute',
                      right: '11px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                    }}
                  />
                  <input
                    type="text"
                    placeholder="بحث بالاسم، الهاتف، المشروع..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="form-input"
                    style={{ padding: '8px 34px 8px 10px', fontSize: '0.78rem', height: '36px' }}
                  />
                </div>

                {/* Stage Pills */}
                <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '8px', marginBottom: '8px' }}>
                  {stageTabs.map((st) => {
                    const isAct = stageFilter === st.id;
                    return (
                      <button
                        key={String(st.id)}
                        onClick={() => setStageFilter(st.id)}
                        style={{
                          padding: '5px 11px',
                          borderRadius: '999px',
                          border: `1px solid ${isAct ? 'var(--primary)' : 'var(--border-color)'}`,
                          background: isAct ? 'var(--primary)' : 'var(--bg-surface)',
                          color: isAct ? '#fff' : 'var(--text-secondary)',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                        }}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>

                {/* Leads Cards */}
                {filteredLeads.length === 0 ? (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '36px 16px',
                      color: 'var(--text-muted)',
                      fontSize: '0.8rem',
                      background: 'var(--bg-surface)',
                      borderRadius: '14px',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    لا يوجد عملاء مطابقون
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {filteredLeads.map((lead) => {
                      const sMeta = STATUS_META[lead.status] || STATUS_META[STATUS.FreshLead];
                      const tMeta = TYPE_LEAD_META[lead.typeLead];
                      return (
                        <div
                          key={lead.id}
                          style={{
                            background: 'var(--bg-surface)',
                            borderRadius: '14px',
                            padding: '12px',
                            border: lead.isDuplicated ? '1.5px solid #ef4444' : '1px solid var(--border-color)',
                            boxShadow: 'var(--shadow-sm)',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '6px' }}>
                            <div onClick={() => { setSelectedLeadId(lead.id); setLeadDetailTab('info'); }} style={{ cursor: 'pointer', flex: 1 }}>
                              <div style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                                {lead.name}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', direction: 'ltr', textAlign: 'right', marginTop: '2px' }}>
                                {lead.phoneNumber}
                              </div>
                            </div>

                            {/* Clickable Status Pill */}
                            <button
                              type="button"
                              onClick={() => openStatusModal(lead)}
                              title="تغيير الحالة وإضافة تعليق"
                              style={{
                                padding: '3px 9px',
                                borderRadius: '999px',
                                border: 'none',
                                background: sMeta.bgColor,
                                color: sMeta.color,
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                fontFamily: 'inherit',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              <RefreshCw size={10} />
                              <span>{sMeta.labelEn}</span>
                            </button>
                          </div>

                          {/* Meta Badges */}
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                            <span>🏢 {lead.projectName || 'غير محدد'}</span>
                            <span>• 📡 {lead.channelName || 'غير محدد'}</span>
                            <span>• 👤 {lead.employeeName || 'غير معيّن'}</span>
                            <span>• {tMeta?.labelEn || 'Sale'}</span>
                            {lead.budget ? <span>• 💰 {formatBudget(lead.budget)}</span> : null}
                          </div>

                          <div style={{ fontSize: '0.67rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                            {formatTime12(lead.created)}
                          </div>

                          {/* Actions Row */}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px solid var(--border-light)' }}>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <a
                                href={`tel:${lead.phoneNumber}`}
                                style={{
                                  padding: '5px 8px',
                                  borderRadius: '8px',
                                  background: 'var(--bg-app)',
                                  color: 'var(--text-primary)',
                                  fontSize: '0.7rem',
                                  textDecoration: 'none',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                }}
                              >
                                <Phone size={12} /> اتصال
                              </a>
                              <a
                                href={`https://wa.me/${(lead.phoneNumber || '').replace(/[^0-9]/g, '')}`}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  padding: '5px 8px',
                                  borderRadius: '8px',
                                  background: 'rgba(16, 185, 129, 0.12)',
                                  color: '#10b981',
                                  fontSize: '0.7rem',
                                  textDecoration: 'none',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                }}
                              >
                                <MessageCircle size={12} /> واتساب
                              </a>
                            </div>

                            <div style={{ display: 'flex', gap: '4px' }}>
                              <button
                                onClick={() => openEditModal(lead)}
                                title="تعديل"
                                style={{
                                  padding: '5px 7px',
                                  borderRadius: '8px',
                                  border: 'none',
                                  background: 'var(--primary-light)',
                                  color: 'var(--primary)',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                }}
                              >
                                <Pencil size={13} />
                              </button>
                              {isAdmin && onDeleteLead && (
                                <button
                                  onClick={() => onDeleteLead(lead.id)}
                                  title="حذف"
                                  style={{
                                    padding: '5px 7px',
                                    borderRadius: '8px',
                                    border: 'none',
                                    background: 'rgba(239, 68, 68, 0.12)',
                                    color: '#ef4444',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                  }}
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB: PROJECTS & GROUPS */}
            {effectiveTab === 'projects' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  المجموعات ({groups.length}) والمشاريع ({projects.length})
                </div>
                {projects.map((p) => {
                  const pLeads = leads.filter((l) => l.projectId === p.id).length;
                  const grp = groups.find((g) => g.id === p.groupId);
                  return (
                    <div
                      key={p.id}
                      style={{
                        background: 'var(--bg-surface)',
                        borderRadius: '12px',
                        padding: '12px 14px',
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>{p.name}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                          <Layers size={11} /> {grp?.name || 'بدون مجموعة'}
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          color: 'var(--primary)',
                          background: 'var(--primary-light)',
                          padding: '3px 9px',
                          borderRadius: '999px',
                        }}
                      >
                        {pLeads} عميل
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB: CHANNELS */}
            {effectiveTab === 'channels' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  القنوات ({channels.length})
                </div>
                {channels.map((ch) => {
                  const cLeads = leads.filter((l) => l.channelId === ch.id).length;
                  return (
                    <div
                      key={ch.id}
                      style={{
                        background: 'var(--bg-surface)',
                        borderRadius: '12px',
                        padding: '12px 14px',
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>{ch.name}</span>
                        {ch.isCampaign && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              color: '#f59e0b',
                              background: 'rgba(245, 158, 11, 0.14)',
                              padding: '2px 7px',
                              borderRadius: '999px',
                            }}
                          >
                            <Megaphone size={10} /> Campaign
                          </span>
                        )}
                      </div>
                      <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--primary)' }}>
                        {cLeads} عميل
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB: ANALYTICS */}
            {effectiveTab === 'analytics' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <div style={{ background: 'var(--bg-surface)', padding: '12px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>إجمالي العملاء</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary)' }}>{leads.length}</div>
                  </div>
                  <div style={{ background: 'var(--bg-surface)', padding: '12px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>حجوزات مؤكدة</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#10b981' }}>
                      {leads.filter((l) => Number(l.status) === STATUS.Reservation).length}
                    </div>
                  </div>
                </div>

                <div style={{ background: 'var(--bg-surface)', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 800, marginBottom: '10px' }}>توزيع المراحل</div>
                  {Object.values(STATUS_META).map((st) => {
                    const count = leads.filter((l) => Number(l.status) === st.id).length;
                    const pct = leads.length > 0 ? Math.round((count / leads.length) * 100) : 0;
                    return (
                      <div key={st.id} style={{ marginBottom: '8px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: '3px' }}>
                          <span>{st.labelEn}</span>
                          <span style={{ fontWeight: 700 }}>{count} ({pct}%)</span>
                        </div>
                        <div style={{ height: '6px', background: 'var(--bg-app)', borderRadius: '999px', overflow: 'hidden' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: st.color }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Navigation Bar */}
          <div
            style={{
              height: '62px',
              background: 'var(--bg-surface)',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              justifyContent: 'space-around',
              alignItems: 'center',
              flexShrink: 0,
            }}
          >
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isAct = effectiveTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => { setActiveTab(tab.id); setSelectedLeadId(null); }}
                  style={{
                    background: 'none',
                    border: 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '3px',
                    color: isAct ? 'var(--primary)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    position: 'relative',
                    fontFamily: 'inherit',
                  }}
                >
                  <Icon size={18} />
                  <span style={{ fontSize: '0.66rem', fontWeight: isAct ? 800 : 500 }}>{tab.label}</span>
                  {tab.badge && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '-4px',
                        left: '-6px',
                        background: '#ef4444',
                        color: '#fff',
                        fontSize: '0.58rem',
                        fontWeight: 800,
                        padding: '1px 5px',
                        borderRadius: '999px',
                      }}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* OVERLAY 1: Lead Preview (Read-only + Comments + Timeline) */}
          {selectedLead && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'var(--bg-app)',
                zIndex: 30,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                style={{
                  padding: '44px 14px 12px',
                  background: 'var(--bg-surface)',
                  borderBottom: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <button
                  onClick={() => setSelectedLeadId(null)}
                  style={{
                    background: 'var(--bg-app)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    padding: '6px',
                    cursor: 'pointer',
                    color: 'var(--text-primary)',
                    display: 'inline-flex',
                  }}
                >
                  <ArrowRight size={16} />
                </button>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: '0.92rem' }}>{selectedLead.name}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', direction: 'ltr', textAlign: 'right' }}>
                    {selectedLead.phoneNumber}
                  </div>
                </div>
              </div>

              {/* Detail Tabs */}
              <div style={{ display: 'flex', gap: '6px', padding: '8px 12px', background: 'var(--bg-surface)', borderBottom: '1px solid var(--border-color)' }}>
                {[
                  { id: 'info', label: 'البيانات' },
                  { id: 'comments', label: `التعليقات (${(selectedLead.comments || []).length})` },
                  { id: 'timeline', label: `النشاط (${timelineEvents.length})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setLeadDetailTab(t.id)}
                    style={{
                      flex: 1,
                      padding: '6px',
                      borderRadius: '8px',
                      border: 'none',
                      background: leadDetailTab === t.id ? 'var(--primary-light)' : 'transparent',
                      color: leadDetailTab === t.id ? 'var(--primary)' : 'var(--text-secondary)',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '12px' }}>
                {leadDetailTab === 'info' && (
                  <div style={{ background: 'var(--bg-surface)', borderRadius: '12px', padding: '14px', border: '1px solid var(--border-color)', fontSize: '0.78rem', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>القناة</span>
                      <strong>{selectedLead.channelName || 'غير محدد'}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>المشروع</span>
                      <strong>{selectedLead.projectName || 'غير محدد'}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>مسؤول المبيعات</span>
                      <strong>{selectedLead.employeeName || 'غير معيّن'}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>النوع / الميزانية</span>
                      <strong>{TYPE_LEAD_META[selectedLead.typeLead]?.labelEn || 'Sale'} — {formatBudget(selectedLead.budget)}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>تاريخ الإنشاء</span>
                      <strong dir="ltr">{formatTime12(selectedLead.created)}</strong>
                    </div>
                  </div>
                )}

                {leadDetailTab === 'comments' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!commentInput.trim()) return;
                        await onAddComment(selectedLead.id, commentInput.trim(), currentUser?.fullName);
                        setCommentInput('');
                      }}
                      style={{ display: 'flex', gap: '6px' }}
                    >
                      <input
                        type="text"
                        className="form-input"
                        placeholder="أضف تعليقاً..."
                        value={commentInput}
                        onChange={(e) => setCommentInput(e.target.value)}
                        style={{ flex: 1, height: '36px', fontSize: '0.78rem' }}
                      />
                      <button type="submit" className="btn btn-primary btn-sm">
                        <Send size={13} />
                      </button>
                    </form>

                    {[...(selectedLead.comments || [])]
                      .sort((a, b) => new Date(b.createdAt || b.created || 0) - new Date(a.createdAt || a.created || 0))
                      .map((c, idx) => (
                        <div key={c.id || idx} style={{ background: 'var(--bg-surface)', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                            <strong style={{ color: 'var(--text-primary)' }}>{c.author || 'المستخدم'}</strong>
                            <span dir="ltr">{formatTime12(c.createdAt || c.created)}</span>
                          </div>
                          <div style={{ fontSize: '0.78rem' }}>{c.text}</div>
                        </div>
                      ))}
                  </div>
                )}

                {leadDetailTab === 'timeline' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {timelineEvents.map((evt) => (
                      <div key={evt.id} style={{ background: 'var(--bg-surface)', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <Sparkles size={13} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '0.76rem', fontWeight: 700 }}>{evt.action}</div>
                          <div style={{ fontSize: '0.66rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', marginTop: '2px' }}>
                            <span><User size={10} /> {evt.by}</span>
                            <span dir="ltr">{formatClock12(evt.date)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* OVERLAY 2: Create / Edit Lead */}
          {isAddOpen && (
            <div style={{ position: 'absolute', inset: 0, background: 'rgba(15, 23, 42, 0.55)', zIndex: 40, display: 'flex', alignItems: 'flex-end' }}>
              <div style={{ width: '100%', maxHeight: '90%', background: 'var(--bg-surface)', borderRadius: '22px 22px 0 0', padding: '18px 16px', overflowY: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800 }}>
                    {editingLead ? 'تعديل بيانات العميل' : 'إضافة عميل جديد'}
                  </h4>
                  <button onClick={() => setIsAddOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                    <X size={18} />
                  </button>
                </div>

                {formError && (
                  <div style={{ padding: '8px 10px', borderRadius: '8px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', fontSize: '0.75rem', marginBottom: '10px', fontWeight: 600 }}>
                    {formError}
                  </div>
                )}

                <form onSubmit={handleSaveForm} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <input type="text" required placeholder="اسم العميل *" value={formName} onChange={(e) => setFormName(e.target.value)} className="form-input" style={{ fontSize: '0.8rem', height: '38px' }} />
                  <input type="text" required placeholder="رقم الهاتف (مثال: +2010...) *" value={formPhone} onChange={(e) => setFormPhone(e.target.value)} className="form-input" style={{ fontSize: '0.8rem', height: '38px', direction: 'ltr', textAlign: 'right' }} />

                  <select required value={formProject} onChange={(e) => { setFormProject(e.target.value); if (!isSalesRep) setFormEmployee(''); }} className="form-select" style={{ fontSize: '0.8rem', height: '38px' }}>
                    <option value="">-- اختر المشروع * --</option>
                    {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>

                  <select required value={formChannel} onChange={(e) => setFormChannel(e.target.value)} className="form-select" style={{ fontSize: '0.8rem', height: '38px' }}>
                    <option value="">-- اختر القناة * --</option>
                    {(editingLead ? channels : creatableChannels).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>

                  <select required value={formType} onChange={(e) => setFormType(Number(e.target.value))} className="form-select" style={{ fontSize: '0.8rem', height: '38px' }}>
                    <option value={TYPE_LEAD.Sale}>شراء (Sale)</option>
                    <option value={TYPE_LEAD.Rent}>إيجار (Rent)</option>
                  </select>

                  <input type="number" placeholder="الميزانية (اختياري)" value={formBudget} onChange={(e) => setFormBudget(e.target.value)} className="form-input" style={{ fontSize: '0.8rem', height: '38px' }} />

                  {!isSalesRep && (
                    <select value={formEmployee} onChange={(e) => setFormEmployee(e.target.value)} className="form-select" style={{ fontSize: '0.8rem', height: '38px' }}>
                      <option value="">{isMarketer && !editingLead ? 'بدون إسناد (يُسند لك تلقائياً)' : '-- اختر مسؤول المبيعات --'}</option>
                      {(() => {
                        const selProj = projects.find((p) => Number(p.id) === Number(formProject));
                        const memberIds = new Set([...(selProj?.employeesIds || []), ...(selProj?.teamLeadersIds || [])]);
                        const projEmps = selProj
                          ? employees.filter((emp) => memberIds.has(emp.id) || (selProj.groupId && Number(emp.groupId) === Number(selProj.groupId)))
                          : employees;
                        return projEmps.map((emp) => <option key={emp.id} value={emp.id}>{emp.name}</option>);
                      })()}
                    </select>
                  )}

                  <button type="submit" disabled={formSubmitting} className="btn btn-primary" style={{ marginTop: '6px', justifyContent: 'center' }}>
                    {formSubmitting ? 'جاري الحفظ...' : editingLead ? 'حفظ التعديلات' : 'إضافة العميل'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* OVERLAY 3: Quick Status + Comment */}
          {statusTarget && (
            <div style={{ position: 'absolute', inset: 0, background: 'rgba(15, 23, 42, 0.55)', zIndex: 45, display: 'flex', alignItems: 'flex-end' }}>
              <div style={{ width: '100%', background: 'var(--bg-surface)', borderRadius: '22px 22px 0 0', padding: '18px 16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800 }}>تغيير حالة العميل</h4>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{statusTarget.name}</span>
                  </div>
                  <button onClick={() => setStatusTarget(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                    <X size={18} />
                  </button>
                </div>

                <form onSubmit={handleConfirmStatus} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <select value={nextStatus} onChange={(e) => setNextStatus(Number(e.target.value))} className="form-select" style={{ fontSize: '0.8rem', height: '38px' }}>
                    {Object.values(STATUS_META).map((s) => <option key={s.id} value={s.id}>{s.labelEn}</option>)}
                  </select>

                  {Number(nextStatus) === STATUS.Cancellation && (
                    <select value={cancelReasonId} onChange={(e) => setCancelReasonId(Number(e.target.value))} className="form-select" style={{ fontSize: '0.8rem', height: '38px' }}>
                      {CANCELLATION_REASONS.map((r) => <option key={r.id} value={r.id}>{r.reason}</option>)}
                    </select>
                  )}

                  <textarea
                    rows={2}
                    placeholder="أضف تعليقاً أو ملاحظة (اختياري)..."
                    value={statusComment}
                    onChange={(e) => setStatusComment(e.target.value)}
                    className="form-textarea"
                    style={{ fontSize: '0.78rem' }}
                  />

                  <button type="submit" disabled={statusSaving} className="btn btn-primary" style={{ justifyContent: 'center' }}>
                    {statusSaving ? 'جاري الحفظ...' : 'حفظ الحالة'}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
