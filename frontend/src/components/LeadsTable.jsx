import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Filter,
  Download,
  Phone,
  MessageCircle,
  Trash2,
  ArrowUpDown,
  UserPlus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  User,
  Pencil,
  RefreshCw,
  Plus,
  Building2,
  Eye,
  X
} from 'lucide-react';
import { STATUS_META, TYPE_LEAD_META, STATUS, TYPE_LEAD, CANCELLATION_REASONS } from '../types/crmConstants';
import { CRM_API } from '../services/api';

export default function LeadsTable({
  leads,
  projects,
  channels,
  employees,
  onSelectLead,
  onEditLead,
  onDeleteLead,
  onAssignEmployee,
  onUpdateStatus,
  onOpenCreateModal,
  pendingDuplicates = [],
  onReviewDuplicate,
  onDeleteDuplicate,
  filterDuplicatesOnly,
  setFilterDuplicatesOnly,
  activeStageTab,
  onStageTabChange
}) {
  const [internalTab, setInternalTab] = useState('ALL'); // ALL, FRESH, FOLLOWUP, ORIENTATION, RESERVED, CANCELLED, DUPLICATED
  const quickTab = activeStageTab !== undefined ? activeStageTab : internalTab;
  const setQuickTab = onStageTabChange || setInternalTab;
  const [localSearch, setLocalSearch] = useState('');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [channelFilter, setChannelFilter] = useState('ALL');
  const [sortField, setSortField] = useState('created');
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [hoveredRowId, setHoveredRowId] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [serverPaged, setServerPaged] = useState(null);

  const canUseServerPaged =
    activeTab === 'ALL' &&
    !localSearch.trim() &&
    projectFilter === 'ALL' &&
    typeFilter === 'ALL' &&
    channelFilter === 'ALL' &&
    sortField === 'created' &&
    !sortAsc;

  useEffect(() => {
    let active = true;
    if (!canUseServerPaged) {
      setServerPaged(null);
      return;
    }
    CRM_API.getLeadsPaged(page, pageSize)
      .then((res) => {
        if (active) setServerPaged(res);
      })
      .catch(() => {
        if (active) setServerPaged(null);
      });
    return () => { active = false; };
  }, [canUseServerPaged, page, pageSize, leads]);
  const [showBulkAssign, setShowBulkAssign] = useState(false);
  const [statusModalTarget, setStatusModalTarget] = useState(null); // { ids: [], label: '' }
  const [nextStatus, setNextStatus] = useState(STATUS.FreshLead);
  const [cancelReasonId, setCancelReasonId] = useState(CANCELLATION_REASONS[0]?.id || 1);
  const [statusComment, setStatusComment] = useState('');
  const [statusSaving, setStatusSaving] = useState(false);
  const [previewDuplicate, setPreviewDuplicate] = useState(null);
  const [processingDupId, setProcessingDupId] = useState(null);

  const runDuplicateAction = async (dupId, fn) => {
    if (processingDupId !== null) return;
    setProcessingDupId(dupId);
    try {
      await fn();
    } finally {
      setProcessingDupId(null);
    }
  };

  const openStatusModal = (ids, currentStatus, label) => {
    setStatusModalTarget({ ids, label });
    setNextStatus(Number(currentStatus ?? STATUS.FreshLead));
    setCancelReasonId(CANCELLATION_REASONS[0]?.id || 1);
    setStatusComment('');
  };

  const handleConfirmStatusChange = async (e) => {
    e.preventDefault();
    if (!statusModalTarget || !onUpdateStatus) return;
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

      for (const id of statusModalTarget.ids) {
        await onUpdateStatus(id, Number(nextStatus), isCancel ? Number(cancelReasonId) : null, note);
      }
      setStatusModalTarget(null);
      setSelectedIds([]);
    } finally {
      setStatusSaving(false);
    }
  };

  const activeTab = filterDuplicatesOnly ? 'DUPLICATED' : quickTab;

  const handleTabClick = (tab) => {
    setQuickTab(tab);
    setPage(1);
    if (tab === 'DUPLICATED') {
      setFilterDuplicatesOnly(true);
    } else if (filterDuplicatesOnly) {
      setFilterDuplicatesOnly(false);
    }
  };

  // Filtering
  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      if (activeTab === 'FRESH' && lead.status !== STATUS.FreshLead) return false;
      if (activeTab === 'FOLLOWUP' && lead.status !== STATUS.FollowUp) return false;
      if (activeTab === 'ORIENTATION' && lead.status !== STATUS.Orientation) return false;
      if (activeTab === 'RESERVED' && lead.status !== STATUS.Reservation) return false;
      if (activeTab === 'CANCELLED' && lead.status !== STATUS.Cancellation) return false;
      if (activeTab === 'DUPLICATED' && !lead.isDuplicated) return false;

      if (projectFilter !== 'ALL' && lead.projectId !== Number(projectFilter)) return false;
      if (typeFilter !== 'ALL' && lead.typeLead !== Number(typeFilter)) return false;
      if (channelFilter !== 'ALL' && lead.channelId !== Number(channelFilter)) return false;

      if (localSearch.trim()) {
        const q = localSearch.toLowerCase().trim();
        const matchName = lead.name?.toLowerCase().includes(q);
        const matchPhone = lead.phoneNumber?.toLowerCase().includes(q);
        const matchProj = lead.projectName?.toLowerCase().includes(q);
        const matchEmp = lead.employeeName?.toLowerCase().includes(q);
        if (!matchName && !matchPhone && !matchProj && !matchEmp) return false;
      }
      return true;
    });
  }, [leads, activeTab, projectFilter, typeFilter, channelFilter, localSearch]);

  // Sorting
  const sortedLeads = useMemo(() => {
    return [...filteredLeads].sort((a, b) => {
      let aVal = a[sortField] ?? '';
      let bVal = b[sortField] ?? '';
      if (sortField === 'budget') {
        aVal = a.budget || 0;
        bVal = b.budget || 0;
      }
      if (aVal < bVal) return sortAsc ? -1 : 1;
      if (aVal > bVal) return sortAsc ? 1 : -1;
      return 0;
    });
  }, [filteredLeads, sortField, sortAsc]);

  // Pagination
  const usingServerPaged = canUseServerPaged && serverPaged !== null;
  const totalCount = usingServerPaged ? serverPaged.totalItems : sortedLeads.length;
  const totalPages = usingServerPaged
    ? serverPaged.totalPages
    : Math.max(1, Math.ceil(sortedLeads.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedLeads = usingServerPaged
    ? serverPaged.items
    : sortedLeads.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const toggleSelectAll = () => {
    const pageIds = paginatedLeads.map((l) => l.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectRow = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const exportCSV = (subset = null) => {
    const target = subset || sortedLeads;
    const headers = ['المعرف', 'الاسم', 'رقم الهاتف', 'الحالة', 'النوع', 'المشروع', 'المبيعات', 'الميزانية', 'القناة', 'تاريخ التسجيل'];
    const rows = target.map((l) => [
      l.id,
      `"${l.name || ''}"`,
      `"${l.phoneNumber || ''}"`,
      STATUS_META[l.status]?.labelAr || l.status,
      TYPE_LEAD_META[l.typeLead]?.labelAr || l.typeLead,
      `"${l.projectName || ''}"`,
      `"${l.employeeName || ''}"`,
      l.budget || 0,
      `"${l.channelName || ''}"`,
      new Date(l.created).toLocaleDateString('ar-EG'),
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `leads_export_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleBulkAssign = async (empId) => {
    if (!empId || !onAssignEmployee) return;
    for (const id of selectedIds) {
      await onAssignEmployee(id, empId);
    }
    setShowBulkAssign(false);
    setSelectedIds([]);
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`هل أنت متأكد من حذف ${selectedIds.length} عميل؟`)) return;
    for (const id of selectedIds) {
      await onDeleteLead(id);
    }
    setSelectedIds([]);
  };

  const getStageDurationDays = (lead) => {
    const refDate = new Date(lead.assigned || lead.created);
    const diff = Math.max(0, Math.floor((Date.now() - refDate.getTime()) / (1000 * 60 * 60 * 24)));
    return `${diff} يوم`;
  };

  const activeFiltersCount = [projectFilter, typeFilter, channelFilter].filter((f) => f !== 'ALL').length;

  const tabs = [
    { id: 'ALL', label: 'كل العملاء', count: leads.length },
    { id: 'FRESH', label: 'جديد (Fresh)' },
    { id: 'FOLLOWUP', label: 'متابعة' },
    { id: 'ORIENTATION', label: 'معاينة' },
    { id: 'RESERVED', label: 'حجز مؤكد (Reservation)' },
    { id: 'CANCELLED', label: 'ملغي (Cancellation)' },
    ...(onReviewDuplicate
      ? [{ id: 'DUPLICATED', label: 'قائمة التكرار', count: pendingDuplicates.length }]
      : []),
  ];

  const allPageSelected =
    paginatedLeads.length > 0 && paginatedLeads.every((l) => selectedIds.includes(l.id));

  return (
    <div style={{ position: 'relative' }}>
      {/* ==================== MOBILE NATIVE APP UI (<= 768px) ==================== */}
      <div className="mobile-only">
        {/* Deep Indigo / Navy Header */}
        <div
          style={{
            background: '#1e2b7a',
            color: '#ffffff',
            padding: 'calc(14px + env(safe-area-inset-top)) 16px 16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#ffffff' }}>
              العملاء
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {onOpenCreateModal && (
                <button
                  type="button"
                  onClick={onOpenCreateModal}
                  title="إضافة عميل"
                  style={{
                    background: 'rgba(255,255,255,0.14)',
                    border: 'none',
                    color: '#fff',
                    width: '34px',
                    height: '34px',
                    borderRadius: '10px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <Plus size={19} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowFilterPanel((p) => !p)}
                title="تصفية"
                style={{
                  background: showFilterPanel ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.14)',
                  border: 'none',
                  color: '#fff',
                  width: '34px',
                  height: '34px',
                  borderRadius: '10px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  position: 'relative',
                }}
              >
                <Filter size={17} />
                {activeFiltersCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '-4px',
                      left: '-4px',
                      background: '#ef4444',
                      color: '#fff',
                      fontSize: '0.62rem',
                      fontWeight: 800,
                      width: '16px',
                      height: '16px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {activeFiltersCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Integrated Rounded White Search Bar */}
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              padding: '4px 10px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.14)',
            }}
          >
            <input
              type="text"
              placeholder="بحث بالاسم أو رقم الهاتف..."
              value={localSearch}
              onChange={(e) => {
                setLocalSearch(e.target.value);
                setPage(1);
              }}
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                background: 'transparent',
                color: '#0f172a',
                fontFamily: 'inherit',
                fontSize: '0.85rem',
                padding: '7px 4px',
              }}
            />
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '10px',
                backgroundColor: '#eff6ff',
                color: '#1e2b7a',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Search size={16} />
            </div>
          </div>
        </div>

        {/* Mobile Filter Drawer */}
        {showFilterPanel && (
          <div style={{ padding: '12px 14px', background: 'var(--bg-surface)', borderBottom: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <select
              className="form-select"
              value={projectFilter}
              onChange={(e) => { setProjectFilter(e.target.value); setPage(1); }}
              style={{ fontSize: '0.8rem', padding: '7px 10px' }}
            >
              <option value="ALL">كل المشاريع</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select
              className="form-select"
              value={channelFilter}
              onChange={(e) => { setChannelFilter(e.target.value); setPage(1); }}
              style={{ fontSize: '0.8rem', padding: '7px 10px' }}
            >
              <option value="ALL">كل القنوات</option>
              {channels.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select
              className="form-select"
              value={typeFilter}
              onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
              style={{ fontSize: '0.8rem', padding: '7px 10px' }}
            >
              <option value="ALL">كل الأنواع</option>
              <option value={TYPE_LEAD.Sale}>شراء (Sale)</option>
              <option value={TYPE_LEAD.Rent}>إيجار (Rent)</option>
            </select>
          </div>
        )}

        {/* Horizontal Stage Pills */}
        <div style={{ padding: '12px 12px 4px' }}>
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderRadius: '14px',
              padding: '5px',
              border: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              overflowX: 'auto',
            }}
          >
            {tabs.map((tab) => {
              const isAct = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabClick(tab.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: isAct ? 'rgba(65, 84, 241, 0.12)' : 'transparent',
                    color: isAct ? 'var(--primary)' : 'var(--text-secondary)',
                    fontFamily: 'inherit',
                    fontSize: '0.76rem',
                    fontWeight: isAct ? 700 : 500,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      style={{
                        backgroundColor: isAct ? 'var(--primary)' : '#e2e8f0',
                        color: isAct ? '#fff' : '#475569',
                        padding: '1px 7px',
                        borderRadius: '999px',
                        fontSize: '0.68rem',
                        fontWeight: 700,
                      }}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile Lead Cards / Pending Duplicates */}
        <div style={{ padding: '8px 12px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {activeTab === 'DUPLICATED' ? (
            pendingDuplicates.length === 0 ? (
              <div
                style={{
                  background: 'var(--bg-surface)',
                  borderRadius: '16px',
                  padding: '32px 16px',
                  textAlign: 'center',
                  color: 'var(--text-muted)',
                  fontSize: '0.85rem',
                  border: '1px solid var(--border-color)',
                }}
              >
                لا توجد محاولات تكرار معلّقة حالياً.
              </div>
            ) : (
              pendingDuplicates.map((dup) => (
                <div
                  key={dup.id}
                  style={{
                    background: 'var(--bg-surface)',
                    borderRadius: '16px',
                    padding: '14px 16px',
                    border: '1px solid var(--border-color)',
                    boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                      {dup.leadName}
                    </span>
                    <span dir="ltr" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {new Date(dup.createdAt).toLocaleString('en-GB', {
                        year: 'numeric', month: '2-digit', day: '2-digit',
                        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
                      })}
                    </span>
                  </div>
                  <div dir="ltr" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'right', marginBottom: '8px' }}>
                    {dup.phoneNumber}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '10px' }}>
                    <span>المشروع: <strong style={{ color: 'var(--text-primary)' }}>{dup.projectName || 'غير محدد'}</strong></span>
                    <span>المسؤول الحالي: <strong style={{ color: 'var(--text-primary)' }}>{dup.currentEmployeeName || 'غير معيّن'}</strong></span>
                    <span>حاول إضافته: <strong style={{ color: '#d97706' }}>{dup.attemptedByName || '—'} ({dup.attemptedByRole || ''})</strong></span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                      onClick={() => setPreviewDuplicate(dup)}
                    >
                      <Eye size={14} />
                      <span>Preview ({dup.attemptsCount || dup.attempts?.length || 1})</span>
                    </button>
                    {onReviewDuplicate && (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ flex: 1, fontSize: '0.74rem' }}
                          onClick={() => onReviewDuplicate(dup.id, 'ReassignToAnotherSalesRep', dup.attemptedByEmployeeId)}
                        >
                          إسناد لـ {dup.attemptedByName}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ flex: 1, fontSize: '0.74rem' }}
                          onClick={() => onReviewDuplicate(dup.id, 'CreateNewLead', dup.attemptedByEmployeeId)}
                        >
                          إنشاء كعميل جديد
                        </button>
                      </>
                    )}
                    {onDeleteDuplicate && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        title="حذف طلب التكرار"
                        style={{ backgroundColor: 'rgba(239, 68, 68, 0.12)', color: '#ef4444', border: 'none' }}
                        onClick={() => onDeleteDuplicate(dup.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )
          ) : filteredLeads.length === 0 ? (
            <div
              style={{
                background: 'var(--bg-surface)',
                borderRadius: '16px',
                padding: '32px 16px',
                textAlign: 'center',
                color: 'var(--text-muted)',
                fontSize: '0.85rem',
                border: '1px solid var(--border-color)',
              }}
            >
              لا توجد بيانات عملاء مطابقة للبحث الحالي.
            </div>
          ) : (
            filteredLeads.map((lead) => {
              const statusMeta = STATUS_META[lead.status] || STATUS_META[STATUS.FreshLead];
              return (
                <div
                  key={lead.id}
                  style={{
                    background: 'var(--bg-surface)',
                    borderRadius: '16px',
                    padding: '14px 16px',
                    border: '1px solid var(--border-color)',
                    boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
                  }}
                >
                  {/* Top Row: Stage Pill + Timestamp */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => openStatusModal([lead.id], lead.status, lead.name)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        border: 'none',
                        backgroundColor: statusMeta.bgColor,
                        color: statusMeta.color,
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        fontFamily: 'inherit',
                        cursor: 'pointer',
                      }}
                    >
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: statusMeta.color }} />
                      <span>{statusMeta.labelEn}</span>
                    </button>

                    <span dir="ltr" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {new Date(lead.created).toLocaleString('en-GB', {
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                        hour12: true,
                      })}
                    </span>
                  </div>

                  {/* Sales Rep Row */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                    <span>مسؤول المبيعات</span>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{lead.employeeName || 'غير معيّن'}</span>
                  </div>

                  {/* Name + Project Row */}
                  <div
                    onClick={() => onSelectLead(lead)}
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px', cursor: 'pointer' }}
                  >
                    <span style={{ fontSize: '0.96rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                      {lead.name}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      <Building2 size={13} />
                      <span>{lead.projectName || 'غير محدد'}</span>
                    </span>
                  </div>

                  {/* Phone + Actions Row */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                    <span dir="ltr" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                      {lead.phoneNumber}
                    </span>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {onEditLead && (
                        <button
                          type="button"
                          onClick={() => onEditLead(lead)}
                          title="تعديل"
                          style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '50%',
                            border: 'none',
                            backgroundColor: 'var(--primary-light)',
                            color: 'var(--primary)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                          }}
                        >
                          <Pencil size={15} />
                        </button>
                      )}
                      {onDeleteLead && (
                        <button
                          type="button"
                          onClick={() => onDeleteLead(lead.id)}
                          title="حذف"
                          style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '50%',
                            border: 'none',
                            backgroundColor: 'rgba(239, 68, 68, 0.12)',
                            color: '#ef4444',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                      <a
                        href={`tel:${lead.phoneNumber}`}
                        title="اتصال"
                        style={{
                          width: '34px',
                          height: '34px',
                          borderRadius: '50%',
                          backgroundColor: '#f1f5f9',
                          color: '#334155',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Phone size={15} />
                      </a>
                      <a
                        href={`https://wa.me/${(lead.phoneNumber || '').replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        title="واتساب"
                        style={{
                          width: '34px',
                          height: '34px',
                          borderRadius: '50%',
                          backgroundColor: '#dcfce7',
                          color: '#16a34a',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <MessageCircle size={15} />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ==================== DESKTOP TABLE UI (> 768px) ==================== */}
      <div
        className="card desktop-only"
        style={{
          borderRadius: '12px',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-sm)',
          overflow: 'hidden',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        {/* Top Toolbar (Segmented Pills + Search + Filter + Export) */}
        <div
          style={{
            padding: '14px 18px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            borderBottom: '1px solid var(--border-color)',
          }}
        >
          {/* Segmented Filter Tabs */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              overflow: 'hidden',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            {tabs.map((tab, idx) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabClick(tab.id)}
                  style={{
                    padding: '7px 13px',
                    border: 'none',
                    borderLeft: idx < tabs.length - 1 ? '1px solid var(--border-color)' : 'none',
                    backgroundColor: isActive ? 'var(--primary-light)' : 'transparent',
                    color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                    fontFamily: 'inherit',
                    fontSize: '0.8rem',
                    fontWeight: isActive ? 700 : 500,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    transition: 'var(--transition)',
                  }}
                >
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span style={{ fontWeight: 800, fontSize: '0.78rem' }}>{tab.count}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Controls: Search, Filter, Export */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: '210px' }}>
              <input
                type="text"
                placeholder="بحث..."
                value={localSearch}
                onChange={(e) => {
                  setLocalSearch(e.target.value);
                  setPage(1);
                }}
                style={{
                  width: '100%',
                  padding: '7px 12px 7px 32px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontFamily: 'inherit',
                  fontSize: '0.82rem',
                  outline: 'none',
                }}
              />
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--primary)',
                }}
              />
            </div>

            <button
              onClick={() => setShowFilterPanel((prev) => !prev)}
              style={{
                padding: '7px 13px',
                borderRadius: '8px',
                border: '1px solid transparent',
                backgroundColor: 'var(--primary-light)',
                color: 'var(--primary)',
                fontFamily: 'inherit',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Filter size={14} />
              <span>تصفية</span>
              <ChevronDown size={14} />
              {activeFiltersCount > 0 && (
                <span
                  style={{
                    backgroundColor: 'var(--primary)',
                    color: '#fff',
                    borderRadius: '999px',
                    width: '18px',
                    height: '18px',
                    fontSize: '0.7rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {activeFiltersCount}
                </span>
              )}
            </button>

            <button
              onClick={() => exportCSV(null)}
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#0f172a',
                color: '#ffffff',
                fontFamily: 'inherit',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Download size={14} />
              <span>تصدير</span>
            </button>
          </div>
        </div>

        {/* Expandable Advanced Filter Row */}
        {showFilterPanel && (
          <div
            style={{
              padding: '12px 18px',
              backgroundColor: 'var(--bg-surface-hover)',
              borderBottom: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <select
              className="form-select"
              style={{ width: 'auto', minWidth: '170px', fontSize: '0.82rem', padding: '6px 10px' }}
              value={projectFilter}
              onChange={(e) => {
                setProjectFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">كل المشاريع</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              className="form-select"
              style={{ width: 'auto', minWidth: '140px', fontSize: '0.82rem', padding: '6px 10px' }}
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">كل الأنواع</option>
              <option value={TYPE_LEAD.Sale}>شراء / بيع (Sale)</option>
              <option value={TYPE_LEAD.Rent}>إيجار (Rent)</option>
            </select>

            <select
              className="form-select"
              style={{ width: 'auto', minWidth: '150px', fontSize: '0.82rem', padding: '6px 10px' }}
              value={channelFilter}
              onChange={(e) => {
                setChannelFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">كل القنوات</option>
              {channels.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {activeFiltersCount > 0 && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setProjectFilter('ALL');
                  setTypeFilter('ALL');
                  setChannelFilter('ALL');
                }}
              >
                <X size={14} /> مسح الفلاتر
              </button>
            )}
          </div>
        )}

        {/* Table */}
        <div style={{ overflowX: 'auto' }}>
          {activeTab === 'DUPLICATED' ? (
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-surface)', borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 700 }}>
                  <th style={{ padding: '12px 16px' }}>العميل الأصلي</th>
                  <th style={{ padding: '12px 14px' }}>رقم الهاتف</th>
                  <th style={{ padding: '12px 14px' }}>المشروع</th>
                  <th style={{ padding: '12px 14px' }}>المسؤول الحالي</th>
                  <th style={{ padding: '12px 14px' }}>حاول إضافته</th>
                  <th style={{ padding: '12px 14px' }}>وقت المحاولة</th>
                  <th style={{ padding: '12px 16px' }}>الإجراء</th>
                </tr>
              </thead>
              <tbody>
                {pendingDuplicates.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '42px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      لا توجد محاولات تكرار معلّقة حالياً.
                    </td>
                  </tr>
                ) : (
                  pendingDuplicates.map((dup) => (
                    <tr key={dup.id} style={{ borderBottom: '1px solid var(--border-light)', fontSize: '0.84rem' }}>
                      <td style={{ padding: '13px 16px', fontWeight: 700, color: 'var(--text-primary)' }}>{dup.leadName}</td>
                      <td style={{ padding: '13px 14px', direction: 'ltr', textAlign: 'right' }}>{dup.phoneNumber}</td>
                      <td style={{ padding: '13px 14px' }}>{dup.projectName || 'غير محدد'}</td>
                      <td style={{ padding: '13px 14px' }}>{dup.currentEmployeeName || 'غير معيّن'}</td>
                      <td style={{ padding: '13px 14px', color: '#d97706', fontWeight: 600 }}>
                        {dup.attemptedByName || '—'} ({dup.attemptedByRole || ''})
                      </td>
                      <td style={{ padding: '13px 14px', fontSize: '0.76rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }} dir="ltr">
                        {new Date(dup.createdAt).toLocaleString('en-GB', {
                          year: 'numeric', month: '2-digit', day: '2-digit',
                          hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
                        })}
                      </td>
                      <td style={{ padding: '13px 16px', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'nowrap', alignItems: 'center' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap' }}
                            onClick={() => setPreviewDuplicate(dup)}
                          >
                            <Eye size={14} />
                            <span>Preview ({dup.attemptsCount || dup.attempts?.length || 1})</span>
                          </button>
                          {onReviewDuplicate && (
                            <>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                style={{ whiteSpace: 'nowrap' }}
                                disabled={processingDupId === dup.id}
                                onClick={() => {
                                  const targetEmpId = dup.attemptedAssignedEmployeeId || dup.attemptedByEmployeeId;
                                  runDuplicateAction(dup.id, () => onReviewDuplicate(dup.id, 'ReassignToAnotherSalesRep', targetEmpId));
                                }}
                              >
                                {processingDupId === dup.id ? 'جاري التنفيذ...' : `إسناد لـ ${dup.attemptedAssignedEmployeeName || dup.attemptedByName}`}
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                style={{ whiteSpace: 'nowrap' }}
                                disabled={processingDupId === dup.id}
                                onClick={() => {
                                  const targetEmpId = dup.attemptedAssignedEmployeeId || dup.attemptedByEmployeeId;
                                  runDuplicateAction(dup.id, () => onReviewDuplicate(dup.id, 'CreateNewLead', targetEmpId));
                                }}
                              >
                                إنشاء كعميل جديد
                              </button>
                            </>
                          )}
                          {onDeleteDuplicate && (
                            <button
                              type="button"
                              className="btn btn-sm"
                              title="حذف طلب التكرار"
                              disabled={processingDupId === dup.id}
                              style={{ backgroundColor: 'rgba(239, 68, 68, 0.12)', color: '#ef4444', border: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap', padding: '6px 10px' }}
                              onClick={() => runDuplicateAction(dup.id, () => onDeleteDuplicate(dup.id))}
                            >
                              <Trash2 size={14} />
                              <span>حذف</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
            <thead>
              <tr
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderBottom: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                }}
              >
                <th style={{ padding: '12px 16px', width: '42px' }}>
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={toggleSelectAll}
                    style={{ width: '15px', height: '15px', cursor: 'pointer', accentColor: 'var(--primary)' }}
                  />
                </th>
                <th style={{ padding: '12px 14px', cursor: 'pointer' }} onClick={() => toggleSort('name')}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <span>الاسم الكامل</span>
                    <ArrowUpDown size={13} color="#9ca3af" />
                  </div>
                </th>
                <th style={{ padding: '12px 14px', cursor: 'pointer' }} onClick={() => toggleSort('phoneNumber')}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <span>رقم الهاتف</span>
                    <ArrowUpDown size={13} color="#9ca3af" />
                  </div>
                </th>
                <th style={{ padding: '12px 14px' }}>المشروع</th>
                <th style={{ padding: '12px 14px' }}>المسؤول (Assigned To)</th>
                <th style={{ padding: '12px 14px', cursor: 'pointer' }} onClick={() => toggleSort('status')}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <span>المرحلة (Stage)</span>
                    <ArrowUpDown size={13} color="#9ca3af" />
                  </div>
                </th>
                <th style={{ padding: '12px 14px' }}>آخر تعليق</th>
                <th style={{ padding: '12px 16px', cursor: 'pointer' }} onClick={() => toggleSort('created')}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <span>مدة المرحلة</span>
                    <ArrowUpDown size={13} color="#9ca3af" />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {paginatedLeads.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: '42px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    لا توجد بيانات عملاء مطابقة للبحث الحالي.
                  </td>
                </tr>
              ) : (
                paginatedLeads.map((lead) => {
                  const statusMeta = STATUS_META[lead.status] || STATUS_META[STATUS.FreshLead];
                  const isSelected = selectedIds.includes(lead.id);
                  const isHovered = hoveredRowId === lead.id;
                  const lastComment =
                    lead.comments && lead.comments.length > 0
                      ? lead.comments[lead.comments.length - 1]
                      : null;

                  return (
                    <tr
                      key={lead.id}
                      onMouseEnter={() => setHoveredRowId(lead.id)}
                      onMouseLeave={() => setHoveredRowId(null)}
                      style={{
                        borderBottom: '1px solid var(--border-light)',
                        backgroundColor: isSelected
                          ? 'var(--bg-row-selected)'
                          : isHovered
                          ? 'var(--bg-surface-hover)'
                          : 'var(--bg-surface)',
                        transition: 'background-color 0.14s ease',
                        fontSize: '0.84rem',
                      }}
                    >
                      <td style={{ padding: '13px 16px' }}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(lead.id)}
                          style={{ width: '15px', height: '15px', cursor: 'pointer', accentColor: 'var(--primary)' }}
                        />
                      </td>

                      {/* Full Name */}
                      <td
                        style={{ padding: '13px 14px', fontWeight: 600, color: 'var(--text-primary)', cursor: 'pointer' }}
                        onClick={() => onSelectLead(lead)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span>{lead.name}</span>
                        </div>
                      </td>

                      {/* Mobile */}
                      <td
                        style={{
                          padding: '13px 14px',
                          direction: 'ltr',
                          textAlign: 'right',
                          color: 'var(--text-secondary)',
                          fontFamily: 'monospace',
                          fontSize: '0.83rem',
                        }}
                      >
                        {lead.phoneNumber}
                      </td>

                      {/* Project Pill */}
                      <td style={{ padding: '13px 14px' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 10px',
                            borderRadius: '999px',
                            backgroundColor: '#f1f5f9',
                            color: '#475569',
                            fontSize: '0.76rem',
                            fontWeight: 600,
                            maxWidth: '170px',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                          title={lead.projectName}
                        >
                          {lead.projectName || 'غير محدد'}
                        </span>
                      </td>

                      {/* Assigned To */}
                      <td style={{ padding: '13px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div
                            style={{
                              width: '26px',
                              height: '26px',
                              borderRadius: '50%',
                              backgroundColor: '#64748b',
                              color: '#fff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              flexShrink: 0,
                            }}
                          >
                            {lead.employeeName ? lead.employeeName.charAt(0) : <User size={13} />}
                          </div>
                          <span style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                            {lead.employeeName || 'غير معيّن'}
                          </span>
                        </div>
                      </td>

                      {/* Stage */}
                      <td style={{ padding: '13px 14px' }}>
                        <div>
                          <button
                            type="button"
                            onClick={() => openStatusModal([lead.id], lead.status, lead.name)}
                            title="اضغط لتغيير الحالة وإضافة تعليق"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '3px 10px',
                              borderRadius: '999px',
                              border: 'none',
                              backgroundColor: statusMeta.bgColor,
                              color: statusMeta.color,
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              fontFamily: 'inherit',
                              cursor: 'pointer',
                            }}
                          >
                            <span
                              style={{
                                width: '6px',
                                height: '6px',
                                borderRadius: '50%',
                                backgroundColor: statusMeta.color,
                              }}
                            />
                            {statusMeta.labelEn}
                          </button>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                            {new Date(lead.created).toLocaleString('en-GB', {
                              year: 'numeric',
                              month: '2-digit',
                              day: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                              hour12: true,
                            })}
                          </div>
                        </div>
                      </td>

                      {/* Last Comment */}
                      <td style={{ padding: '13px 14px', maxWidth: '180px' }}>
                        {lastComment ? (
                          <div
                            style={{
                              fontSize: '0.78rem',
                              color: 'var(--text-secondary)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                            title={lastComment.text}
                          >
                            {lastComment.text}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>—</span>
                        )}
                      </td>

                      {/* Stage Duration + Hover/Selected Preview Actions */}
                      <td style={{ padding: '13px 16px', minWidth: '180px' }}>
                        {isHovered || isSelected ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <button
                              onClick={() => onSelectLead(lead)}
                              style={{
                                padding: '5px 14px',
                                borderRadius: '6px',
                                border: 'none',
                                backgroundColor: 'var(--primary)',
                                color: '#fff',
                                fontFamily: 'inherit',
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              Preview
                            </button>
                            <a
                              href={`tel:${lead.phoneNumber}`}
                              title="اتصال"
                              style={{ color: '#475569', display: 'inline-flex', padding: '4px' }}
                            >
                              <Phone size={15} />
                            </a>
                            <a
                              href={`https://wa.me/${(lead.phoneNumber || '').replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              title="واتساب"
                              style={{ color: '#10b981', display: 'inline-flex', padding: '4px' }}
                            >
                              <MessageCircle size={15} />
                            </a>
                            {onDeleteLead && (
                              <button
                                onClick={() => onDeleteLead(lead.id)}
                                title="حذف"
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  color: '#ef4444',
                                  cursor: 'pointer',
                                  padding: '4px',
                                  display: 'inline-flex',
                                }}
                              >
                                <Trash2 size={15} />
                              </button>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                            {getStageDurationDays(lead)}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
          )}
        </div>

        {/* Pagination Footer */}
        <div
          style={{
            padding: '12px 18px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            borderTop: '1px solid var(--border-color)',
            fontSize: '0.8rem',
            color: 'var(--text-secondary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>عرض</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                style={{
                  padding: '4px 8px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontFamily: 'inherit',
                  fontSize: '0.8rem',
                }}
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
            <span>
              عرض {totalCount === 0 ? 0 : (safePage - 1) * pageSize + 1} إلى{' '}
              {Math.min(safePage * pageSize, totalCount)} من أصل {totalCount}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              style={{
                padding: '5px 10px',
                borderRadius: '6px',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-surface)',
                color: safePage <= 1 ? 'var(--text-muted)' : 'var(--text-primary)',
                cursor: safePage <= 1 ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontFamily: 'inherit',
                fontSize: '0.78rem',
              }}
            >
              <ChevronRight size={14} /> السابق
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: safePage === p ? 'var(--primary-light)' : 'transparent',
                  color: safePage === p ? 'var(--primary)' : 'var(--text-secondary)',
                  fontWeight: safePage === p ? 700 : 500,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  fontSize: '0.8rem',
                }}
              >
                {p}
              </button>
            ))}
            <button
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              style={{
                padding: '5px 10px',
                borderRadius: '6px',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-surface)',
                color: safePage >= totalPages ? 'var(--text-muted)' : 'var(--text-primary)',
                cursor: safePage >= totalPages ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontFamily: 'inherit',
                fontSize: '0.78rem',
              }}
            >
              التالي <ChevronLeft size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Floating Dark Bulk Action Bar (shown when rows are selected) */}
      {selectedIds.length > 0 && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: '#111827',
            color: '#ffffff',
            padding: '10px 18px',
            borderRadius: '10px',
            boxShadow: '0 14px 30px rgba(0,0,0,0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            zIndex: 90,
            fontSize: '0.83rem',
          }}
        >
          <span style={{ fontWeight: 700, color: '#93c5fd' }}>
            {selectedIds.length} محدد
          </span>

          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowBulkAssign((prev) => !prev)}
              style={{
                background: 'none',
                border: 'none',
                color: '#fff',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontFamily: 'inherit',
                fontSize: '0.82rem',
              }}
            >
              <UserPlus size={15} />
              <span>تعيين لمبيعات (Assign)</span>
            </button>
            {showBulkAssign && (
              <div
                style={{
                  position: 'absolute',
                  bottom: '38px',
                  right: 0,
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  padding: '6px',
                  minWidth: '190px',
                  boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
                }}
              >
                {employees.map((emp) => (
                  <button
                    key={emp.id}
                    onClick={() => handleBulkAssign(emp.id)}
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'right',
                      padding: '7px 10px',
                      background: 'none',
                      border: 'none',
                      color: '#f8fafc',
                      cursor: 'pointer',
                      borderRadius: '6px',
                      fontFamily: 'inherit',
                      fontSize: '0.8rem',
                    }}
                  >
                    {emp.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {onUpdateStatus && (
            <button
              onClick={() => {
                const firstLead = leads.find((l) => l.id === selectedIds[0]);
                const label =
                  selectedIds.length === 1
                    ? firstLead?.name || 'العميل'
                    : `${selectedIds.length} عملاء`;
                openStatusModal(selectedIds, firstLead?.status ?? STATUS.FreshLead, label);
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#86efac',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontFamily: 'inherit',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
            >
              <RefreshCw size={15} />
              <span>تغيير الحالة</span>
            </button>
          )}

          {selectedIds.length === 1 && onEditLead && (
            <button
              onClick={() => {
                const targetLead = leads.find((l) => l.id === selectedIds[0]);
                if (targetLead) {
                  onEditLead(targetLead);
                  setSelectedIds([]);
                }
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#93c5fd',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontFamily: 'inherit',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
            >
              <Pencil size={15} />
              <span>تعديل</span>
            </button>
          )}

          <button
            onClick={() => exportCSV(leads.filter((l) => selectedIds.includes(l.id)))}
            style={{
              background: 'none',
              border: 'none',
              color: '#fff',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontFamily: 'inherit',
              fontSize: '0.82rem',
            }}
          >
            <Download size={15} />
            <span>تصدير المحدد</span>
          </button>

          {onDeleteLead && (
            <button
              onClick={handleBulkDelete}
              style={{
                background: 'none',
                border: 'none',
                color: '#fca5a5',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontFamily: 'inherit',
                fontSize: '0.82rem',
              }}
            >
              <Trash2 size={15} />
              <span>حذف</span>
            </button>
          )}

          <button
            onClick={() => setSelectedIds([])}
            title="إلغاء التحديد"
            style={{
              background: 'none',
              border: 'none',
              color: '#9ca3af',
              cursor: 'pointer',
              display: 'inline-flex',
            }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Quick Change Status + Comment Modal */}
      {statusModalTarget && (
        <div className="modal-overlay" onClick={() => setStatusModalTarget(null)}>
          <div
            className="modal-content"
            style={{ maxWidth: '460px', width: '94vw' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                padding: '18px 22px',
                borderBottom: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'var(--bg-app)',
                borderRadius: 'var(--radius-xl) var(--radius-xl) 0 0',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  تغيير حالة العميل
                </h3>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  {statusModalTarget.label}
                </span>
              </div>
              <button className="btn-icon" onClick={() => setStatusModalTarget(null)} style={{ borderRadius: '50%' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleConfirmStatusChange} style={{ padding: '20px 22px' }}>
              <div className="form-group">
                <label className="form-label">الحالة الجديدة (Status) *</label>
                <select
                  className="form-select"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(Number(e.target.value))}
                >
                  {Object.values(STATUS_META).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              {Number(nextStatus) === STATUS.Cancellation && (
                <div className="form-group">
                  <label className="form-label">سبب الإلغاء *</label>
                  <select
                    className="form-select"
                    value={cancelReasonId}
                    onChange={(e) => setCancelReasonId(Number(e.target.value))}
                  >
                    {CANCELLATION_REASONS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.reason}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">إضافة تعليق / ملاحظة (اختياري)</label>
                <textarea
                  rows={3}
                  className="form-textarea"
                  placeholder="اكتب تعليقاً أو ملاحظة المتابعة..."
                  value={statusComment}
                  onChange={(e) => setStatusComment(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '14px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setStatusModalTarget(null)} disabled={statusSaving}>
                  إلغاء
                </button>
                <button type="submit" className="btn btn-primary" disabled={statusSaving}>
                  {statusSaving ? 'جاري الحفظ...' : 'حفظ الحالة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Duplicate Attempts Preview Modal */}
      {previewDuplicate && (
        <div className="modal-overlay" onClick={() => setPreviewDuplicate(null)}>
          <div
            className="modal-content"
            style={{ maxWidth: '680px', width: '95vw' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                padding: '18px 22px',
                borderBottom: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'var(--bg-app)',
                borderRadius: 'var(--radius-xl) var(--radius-xl) 0 0',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  معاينة محاولات التكرار (Duplicate Preview)
                </h3>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {previewDuplicate.leadName} — <span dir="ltr">{previewDuplicate.phoneNumber}</span>
                </span>
              </div>
              <button className="btn-icon" onClick={() => setPreviewDuplicate(null)} style={{ borderRadius: '50%' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* Original Lead Card */}
              <div
                style={{
                  backgroundColor: 'var(--bg-app)',
                  borderRadius: '12px',
                  border: '1px solid var(--border-color)',
                  padding: '16px',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--primary)', marginBottom: '10px' }}>
                  العميل الأصلي (Original Lead)
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '10px 16px',
                    fontSize: '0.82rem',
                  }}
                >
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>الاسم: </span>
                    <strong>{previewDuplicate.leadName}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>الهاتف: </span>
                    <strong dir="ltr">{previewDuplicate.phoneNumber}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>المشروع: </span>
                    <strong>{previewDuplicate.projectName || 'غير محدد'}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>القناة: </span>
                    <strong>{previewDuplicate.channelName || 'غير محدد'}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>المسؤول الحالي: </span>
                    <strong>{previewDuplicate.currentEmployeeName || 'غير معيّن'}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>تاريخ الإنشاء: </span>
                    <strong dir="ltr">
                      {new Date(previewDuplicate.leadCreatedAt || previewDuplicate.createdAt).toLocaleString('en-GB', {
                        year: 'numeric', month: '2-digit', day: '2-digit',
                        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
                      })}
                    </strong>
                  </div>
                </div>
              </div>

              {/* All Attempts List */}
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '10px' }}>
                  جميع محاولات التكرار ({previewDuplicate.attempts?.length || 1})
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(previewDuplicate.attempts && previewDuplicate.attempts.length > 0
                    ? previewDuplicate.attempts
                    : [
                        {
                          id: previewDuplicate.id,
                          attemptedByEmployeeId: previewDuplicate.attemptedByEmployeeId,
                          attemptedByName: previewDuplicate.attemptedByName,
                          attemptedByRole: previewDuplicate.attemptedByRole,
                          status: 'Pending',
                          createdAt: previewDuplicate.createdAt,
                        },
                      ]
                  ).map((att, index) => {
                    const isPending = att.status === 'Pending';
                    const statusLabel =
                      att.status === 'Pending'
                        ? 'بانتظار المراجعة'
                        : att.status === 'Reassigned'
                        ? 'تم الإسناد'
                        : 'تم الإنشاء';
                    const statusBg =
                      att.status === 'Pending'
                        ? 'rgba(245, 158, 11, 0.14)'
                        : 'rgba(16, 185, 129, 0.14)';
                    const statusColor = att.status === 'Pending' ? '#d97706' : '#059669';

                    return (
                      <div
                        key={att.id || index}
                        style={{
                          padding: '14px 16px',
                          borderRadius: '12px',
                          border: '1px solid var(--border-color)',
                          backgroundColor: 'var(--bg-surface)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                padding: '2px 7px',
                                borderRadius: '6px',
                                backgroundColor: 'var(--primary-light)',
                                color: 'var(--primary)',
                              }}
                            >
                              محاولة #{previewDuplicate.attempts?.length ? previewDuplicate.attempts.length - index : 1}
                            </span>
                            <span style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                              {att.attemptedByName || '—'}
                            </span>
                            <span style={{ fontSize: '0.74rem', color: 'var(--primary)', fontWeight: 600 }}>
                              ({att.attemptedByRole || ''})
                            </span>
                          </div>

                          <span
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              padding: '3px 9px',
                              borderRadius: '999px',
                              backgroundColor: statusBg,
                              color: statusColor,
                            }}
                          >
                            {statusLabel}
                          </span>
                        </div>

                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                            gap: '8px 14px',
                            fontSize: '0.8rem',
                          }}
                        >
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>الاسم المدخل: </span>
                            <strong>{att.attemptedName || '—'}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>رقم الهاتف: </span>
                            <strong dir="ltr">{att.attemptedPhoneNumber || previewDuplicate.phoneNumber}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>المشروع المطلوب: </span>
                            <strong>{att.attemptedProjectName || '—'}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>القناة: </span>
                            <strong>{att.attemptedChannelName || '—'}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>نوع الطلب: </span>
                            <strong>{att.attemptedTypeLead || '—'}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>الميزانية: </span>
                            <strong>{att.attemptedBudget ? `${Number(att.attemptedBudget).toLocaleString()} ج.م` : 'غير محددة'}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>المسؤول المطلوب: </span>
                            <strong>{att.attemptedAssignedEmployeeName || att.attemptedByName || '—'}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>وقت المحاولة: </span>
                            <strong dir="ltr">
                              {new Date(att.createdAt).toLocaleString('en-GB', {
                                year: 'numeric', month: '2-digit', day: '2-digit',
                                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
                              })}
                            </strong>
                          </div>
                          {att.duplicateLeadId && (
                            <div>
                              <span style={{ color: 'var(--text-muted)' }}>رقم العميل الجديد: </span>
                              <strong>#{att.duplicateLeadId}</strong>
                            </div>
                          )}
                        </div>

                        {isPending && (onReviewDuplicate || onDeleteDuplicate) && (
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '4px' }}>
                            {onReviewDuplicate && (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={processingDupId === att.id}
                                  onClick={async () => {
                                    const targetEmpId = att.attemptedAssignedEmployeeId || att.attemptedByEmployeeId;
                                    await runDuplicateAction(att.id, async () => {
                                      await onReviewDuplicate(att.id, 'ReassignToAnotherSalesRep', targetEmpId);
                                      setPreviewDuplicate(null);
                                    });
                                  }}
                                >
                                  {processingDupId === att.id ? 'جاري التنفيذ...' : `إسناد لـ ${att.attemptedAssignedEmployeeName || att.attemptedByName}`}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  disabled={processingDupId === att.id}
                                  onClick={async () => {
                                    const targetEmpId = att.attemptedAssignedEmployeeId || att.attemptedByEmployeeId;
                                    await runDuplicateAction(att.id, async () => {
                                      await onReviewDuplicate(att.id, 'CreateNewLead', targetEmpId);
                                      setPreviewDuplicate(null);
                                    });
                                  }}
                                >
                                  إنشاء كعميل جديد
                                </button>
                              </>
                            )}
                            {onDeleteDuplicate && (
                              <button
                                type="button"
                                className="btn btn-sm"
                                style={{ backgroundColor: 'rgba(239, 68, 68, 0.12)', color: '#ef4444', border: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                onClick={async () => {
                                  await onDeleteDuplicate(att.id);
                                  setPreviewDuplicate(null);
                                }}
                              >
                                <Trash2 size={14} />
                                <span>حذف</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
