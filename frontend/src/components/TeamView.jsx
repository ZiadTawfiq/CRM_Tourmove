import React, { useState, useMemo, useEffect } from 'react';
import {
  Mail,
  Phone,
  UserPlus,
  Pencil,
  Trash2,
  Check,
  X,
  Layers,
  Users,
  Search,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { ROLE_LABELS, ROLES } from '../types/crmConstants';
import { CRM_API } from '../services/api';

export default function TeamView({
  employees,
  groups = [],
  leads,
  currentUser,
  onOpenSignup,
  onUpdateEmployee,
  onDeleteEmployee
}) {
  const isAdmin = currentUser && Number(currentUser.role) === ROLES.Admin;

  // Filters
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [groupFilter, setGroupFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [serverPaged, setServerPaged] = useState(null);

  // Inline Edit
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState(ROLES.SalesRep);
  const [editPassword, setEditPassword] = useState('');
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [editError, setEditError] = useState('');

  const startEdit = (emp) => {
    setEditingId(emp.id);
    setEditName(emp.name);
    setEditEmail(emp.email);
    setEditRole(Number(emp.role));
    setEditPassword('');
    setShowEditPassword(false);
    setEditError('');
  };

  const handleSaveEdit = async (id) => {
    if (!editName.trim() || !editEmail.trim()) return;
    setEditError('');
    try {
      await onUpdateEmployee(id, {
        fullName: editName.trim(),
        email: editEmail.trim(),
        role: Number(editRole),
        newPassword: editPassword.trim() || undefined,
      });
      setEditingId(null);
      setEditPassword('');
    } catch (err) {
      setEditError(err.message || 'تعذر حفظ التعديلات');
    }
  };

  const handleDeleteClick = async (emp) => {
    if (!window.confirm(`هل أنت متأكد من حذف الموظف "${emp.name}"؟`)) return;
    try {
      await onDeleteEmployee(emp.id);
    } catch (err) {
      alert(err.message || 'تعذر حذف الموظف');
    }
  };

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      if (roleFilter !== 'ALL' && Number(emp.role) !== Number(roleFilter)) return false;

      if (groupFilter !== 'ALL') {
        const grp = groups.find((g) => g.id === Number(groupFilter));
        if (!grp) return false;
        const inLeaders = (grp.teamLeadersIds || []).includes(emp.id);
        const inReps = (grp.employeesIds || []).includes(emp.id);
        if (!inLeaders && !inReps) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = (emp.name || '').toLowerCase().includes(q);
        const matchEmail = (emp.email || '').toLowerCase().includes(q);
        if (!matchName && !matchEmail) return false;
      }
      return true;
    });
  }, [employees, groups, roleFilter, groupFilter, searchQuery]);

  const canUseServerPaged =
    roleFilter === 'ALL' &&
    groupFilter === 'ALL' &&
    !searchQuery.trim();

  useEffect(() => {
    let active = true;
    if (!canUseServerPaged) {
      setServerPaged(null);
      return;
    }
    CRM_API.getEmployeesPaged(page, pageSize)
      .then((res) => {
        if (active) setServerPaged(res);
      })
      .catch(() => {
        if (active) setServerPaged(null);
      });
    return () => { active = false; };
  }, [canUseServerPaged, page, pageSize, employees]);

  const usingServerPaged = canUseServerPaged && serverPaged !== null;
  const totalCount = usingServerPaged ? serverPaged.totalItems : filteredEmployees.length;
  const totalPages = usingServerPaged
    ? serverPaged.totalPages
    : Math.max(1, Math.ceil(filteredEmployees.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedEmployees = usingServerPaged
    ? serverPaged.items
    : filteredEmployees.slice((safePage - 1) * pageSize, safePage * pageSize);

  const roleTabs = [
    { id: 'ALL', label: 'الكل', count: employees.length },
    { id: ROLES.Admin, label: 'Admin', count: employees.filter(e => Number(e.role) === ROLES.Admin).length },
    { id: ROLES.TeamLeader, label: 'Team Leader', count: employees.filter(e => Number(e.role) === ROLES.TeamLeader).length },
    { id: ROLES.SalesRep, label: 'Sales Rep', count: employees.filter(e => Number(e.role) === ROLES.SalesRep).length },
    { id: ROLES.Marketer, label: 'Marketer', count: employees.filter(e => Number(e.role) === ROLES.Marketer).length },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
            فريق العمل ومسؤولو المبيعات (Sales Team & Employees)
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '4px 0 0' }}>
            هيكل الصلاحيات والأدوار (Admin, SalesRep, TeamLeader, Marketer) ومتابعة توزيع العملاء
          </p>
        </div>
        {isAdmin && onOpenSignup && (
          <button
            onClick={onOpenSignup}
            className="btn btn-primary"
            style={{ borderRadius: '8px', padding: '8px 16px', fontWeight: 700 }}
          >
            <UserPlus size={16} />
            <span>إنشاء حساب موظف (Sign Up)</span>
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderRadius: '12px',
          border: '1px solid var(--border-color)',
          padding: '12px 16px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        {/* Role Filter Pills */}
        <div
          style={{
            display: 'inline-flex',
            flexWrap: 'wrap',
            border: '1px solid var(--border-color)',
            borderRadius: '8px',
            overflow: 'hidden',
          }}
        >
          {roleTabs.map((tab, idx) => {
            const active = String(roleFilter) === String(tab.id);
            return (
              <button
                key={tab.id}
                onClick={() => setRoleFilter(tab.id)}
                style={{
                  padding: '6px 12px',
                  border: 'none',
                  borderLeft: idx < roleTabs.length - 1 ? '1px solid var(--border-color)' : 'none',
                  backgroundColor: active ? 'var(--primary-light)' : 'transparent',
                  color: active ? 'var(--primary)' : 'var(--text-secondary)',
                  fontFamily: 'inherit',
                  fontSize: '0.78rem',
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <span>{tab.label}</span>
                <span style={{ fontWeight: 800 }}>{tab.count}</span>
              </button>
            );
          })}
        </div>

        {/* Search + Group Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            style={{
              padding: '7px 10px',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              fontFamily: 'inherit',
              fontSize: '0.8rem',
            }}
          >
            <option value="ALL">كل المجموعات</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>

          <div style={{ position: 'relative', width: '210px' }}>
            <input
              type="text"
              placeholder="بحث بالاسم أو البريد..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '7px 12px 7px 32px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontFamily: 'inherit',
                fontSize: '0.8rem',
                outline: 'none',
              }}
            />
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--primary)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Employees Grid */}
      {filteredEmployees.length === 0 ? (
        <div style={{ padding: '32px', textAlign: 'center', backgroundColor: 'var(--bg-surface)', borderRadius: '12px', border: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
          لا يوجد موظفون مطابقون للبحث أو التصفية الحالية.
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: '20px'
        }}>
          {paginatedEmployees.map(emp => {
            const empLeads = leads.filter(l => l.employeeId === emp.id);
            const isEditing = editingId === emp.id;
            const isTeamLeader = Number(emp.role) === ROLES.TeamLeader;
            const isSalesRep = Number(emp.role) === ROLES.SalesRep;
            const managedGroups = isTeamLeader
              ? groups.filter(g => (g.teamLeadersIds || []).includes(emp.id))
              : [];
            const managedSalesIds = Array.from(
              new Set(managedGroups.flatMap(g => g.employeesIds || []))
            );
            const managedSalesReps = managedSalesIds
              .map(id => employees.find(e => e.id === id))
              .filter(Boolean);

            const salesGroups = isSalesRep
              ? groups.filter(g => (g.employeesIds || []).includes(emp.id))
              : [];
            const salesLeaderIds = Array.from(
              new Set(salesGroups.flatMap(g => g.teamLeadersIds || []))
            );
            const salesLeaders = salesLeaderIds
              .map(id => employees.find(e => e.id === id))
              .filter(Boolean);

            return (
              <div
                key={emp.id}
                className="glass-card"
                style={{
                  padding: '22px',
                  backgroundColor: 'var(--bg-surface)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px'
                }}
              >
                {isEditing ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {editError && (
                      <div style={{ padding: '8px', borderRadius: '6px', backgroundColor: '#fef2f2', color: '#dc2626', fontSize: '0.75rem' }}>
                        {editError}
                      </div>
                    )}
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="الاسم الكامل"
                      style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--primary)', fontFamily: 'inherit', fontSize: '0.84rem' }}
                    />
                    <input
                      type="email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      placeholder="البريد الإلكتروني"
                      style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border-color)', fontFamily: 'inherit', fontSize: '0.84rem' }}
                    />
                    <select
                      value={editRole}
                      onChange={(e) => setEditRole(Number(e.target.value))}
                      style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border-color)', fontFamily: 'inherit', fontSize: '0.84rem' }}
                    >
                      {Object.entries(ROLE_LABELS).map(([val, label]) => (
                        <option key={val} value={val}>{label}</option>
                      ))}
                    </select>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showEditPassword ? 'text' : 'password'}
                        value={editPassword}
                        onChange={(e) => setEditPassword(e.target.value)}
                        placeholder="كلمة مرور جديدة (اختياري)"
                        style={{ width: '100%', padding: '8px 10px 8px 34px', borderRadius: '6px', border: '1px solid var(--border-color)', fontFamily: 'inherit', fontSize: '0.82rem' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowEditPassword((p) => !p)}
                        style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'inline-flex' }}
                      >
                        {showEditPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => handleSaveEdit(emp.id)} className="btn btn-primary btn-sm" style={{ flex: 1, justifyContent: 'center' }}>
                        <Check size={14} /> حفظ
                      </button>
                      <button onClick={() => setEditingId(null)} className="btn btn-secondary btn-sm" style={{ flex: 1, justifyContent: 'center' }}>
                        <X size={14} /> إلغاء
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                          width: '46px',
                          height: '46px',
                          borderRadius: '14px',
                          background: 'var(--primary-gradient)',
                          color: '#fff',
                          fontWeight: 800,
                          fontSize: '1.1rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}>
                          {emp.name[0]}
                        </div>
                        <div>
                          <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                            {emp.name}
                          </h4>
                          <span style={{ fontSize: '0.75rem', color: 'var(--primary)', fontWeight: 600 }}>
                            {ROLE_LABELS[emp.role] || 'عضو فريق'}
                          </span>
                        </div>
                      </div>

                      {isAdmin && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <button
                            onClick={() => startEdit(emp)}
                            title="تعديل الموظف وكلمة المرور"
                            style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', padding: '5px' }}
                          >
                            <Pencil size={15} />
                          </button>
                          {currentUser?.id !== emp.id && (
                            <button
                              onClick={() => handleDeleteClick(emp)}
                              title="حذف الموظف"
                              style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '5px' }}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div style={{
                      padding: '12px',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--bg-app)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      fontSize: '0.82rem'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
                        <Mail size={14} />
                        <span>{emp.email}</span>
                      </div>
                      {emp.phone && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
                          <Phone size={14} />
                          <span dir="ltr">{emp.phone}</span>
                        </div>
                      )}
                    </div>

                    {isTeamLeader && (
                      <div style={{
                        padding: '12px',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--bg-app)',
                        border: '1px solid var(--border-light)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                        fontSize: '0.78rem'
                      }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontWeight: 700, marginBottom: '5px' }}>
                            <Layers size={13} color="#4154f1" />
                            <span>المجموعات ({managedGroups.length}):</span>
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                            {managedGroups.length === 0 ? (
                              <span style={{ color: 'var(--text-muted)' }}>لا توجد مجموعات مسندة</span>
                            ) : (
                              managedGroups.map(g => (
                                <span key={g.id} style={{ padding: '2px 8px', borderRadius: '999px', backgroundColor: '#eef2ff', color: '#4154f1', fontWeight: 700, fontSize: '0.74rem' }}>
                                  {g.name}
                                </span>
                              ))
                            )}
                          </div>
                        </div>

                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontWeight: 700, marginBottom: '5px' }}>
                            <Users size={13} color="#10b981" />
                            <span>السيلز ({managedSalesReps.length}):</span>
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                            {managedSalesReps.length === 0 ? (
                              <span style={{ color: 'var(--text-muted)' }}>لا يوجد سيلز</span>
                            ) : (
                              managedSalesReps.map(sr => (
                                <span key={sr.id} style={{ padding: '2px 8px', borderRadius: '999px', backgroundColor: '#ecfdf5', color: '#059669', fontWeight: 700, fontSize: '0.74rem' }}>
                                  {sr.name}
                                </span>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {isSalesRep && (
                      <div style={{
                        padding: '12px',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--bg-app)',
                        border: '1px solid var(--border-light)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                        fontSize: '0.78rem'
                      }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontWeight: 700, marginBottom: '5px' }}>
                            <Layers size={13} color="#4154f1" />
                            <span>المجموعة ({salesGroups.length}):</span>
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                            {salesGroups.length === 0 ? (
                              <span style={{ color: 'var(--text-muted)' }}>غير منضم لمجموعة</span>
                            ) : (
                              salesGroups.map(g => (
                                <span key={g.id} style={{ padding: '2px 8px', borderRadius: '999px', backgroundColor: '#eef2ff', color: '#4154f1', fontWeight: 700, fontSize: '0.74rem' }}>
                                  {g.name}
                                </span>
                              ))
                            )}
                          </div>
                        </div>

                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontWeight: 700, marginBottom: '5px' }}>
                            <Users size={13} color="#10b981" />
                            <span>التيم ليدر ({salesLeaders.length}):</span>
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                            {salesLeaders.length === 0 ? (
                              <span style={{ color: 'var(--text-muted)' }}>غير محدد</span>
                            ) : (
                              salesLeaders.map(tl => (
                                <span key={tl.id} style={{ padding: '2px 8px', borderRadius: '999px', backgroundColor: '#ecfdf5', color: '#059669', fontWeight: 700, fontSize: '0.74rem' }}>
                                  {tl.name}
                                </span>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: '8px',
                      borderTop: '1px solid var(--border-light)',
                      fontSize: '0.8rem'
                    }}>
                      <span style={{ color: 'var(--text-muted)' }}>العملاء المسندين:</span>
                      <span style={{
                        fontWeight: 800,
                        color: 'var(--primary)',
                        backgroundColor: 'var(--primary-light)',
                        padding: '2px 8px',
                        borderRadius: '999px'
                      }}>
                        {empLeads.length} عميل
                      </span>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {totalCount > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '12px 16px',
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '12px',
            border: '1px solid var(--border-color)',
            fontSize: '0.82rem',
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
      )}
    </div>
  );
}
