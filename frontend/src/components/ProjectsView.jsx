import React, { useState } from 'react';
import { Building2, ArrowUpRight, FolderPlus, Plus, Trash2, Layers, X, Pencil, Check, Shield, Users } from 'lucide-react';
import { ROLES } from '../types/crmConstants';

export default function ProjectsView({
  projects,
  groups = [],
  employees = [],
  leads,
  currentUser,
  onFilterProject,
  onCreateGroup,
  onUpdateGroup,
  onDeleteGroup,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
  onAssignProjectToGroup,
  onAssignTeamLeadersToGroup,
  onRemoveTeamLeaderFromGroup,
  onAssignSalesRepsToGroup,
  onRemoveSalesRepFromGroup
}) {
  const isAdmin = currentUser && Number(currentUser.role) === ROLES.Admin;
  const [groupName, setGroupName] = useState('');
  const [newGroupLeaderIds, setNewGroupLeaderIds] = useState([]);
  const [newGroupRepIds, setNewGroupRepIds] = useState([]);
  const [editingGroupId, setEditingGroupId] = useState(null);
  const [editingGroupName, setEditingGroupName] = useState('');

  const [projName, setProjName] = useState('');
  const [projGroupId, setProjGroupId] = useState('');
  const [editingProjId, setEditingProjId] = useState(null);
  const [editingProjName, setEditingProjName] = useState('');
  const [editingProjGroupId, setEditingProjGroupId] = useState('');

  const teamLeadersList = employees.filter((e) => Number(e.role) === ROLES.TeamLeader);
  const salesRepsList = employees.filter((e) => Number(e.role) === ROLES.SalesRep);

  const getEmployeeName = (id) => {
    const emp = employees.find((e) => e.id === id);
    return emp ? emp.name : id;
  };

  const toggleNewLeader = (id) => {
    setNewGroupLeaderIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleNewRep = (id) => {
    setNewGroupRepIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAddGroup = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    await onCreateGroup({
      name: groupName.trim(),
      teamLeadersIds: newGroupLeaderIds,
      employeesIds: newGroupRepIds,
    });
    setGroupName('');
    setNewGroupLeaderIds([]);
    setNewGroupRepIds([]);
  };

  const handleSaveGroupEdit = async (id) => {
    if (!editingGroupName.trim()) return;
    await onUpdateGroup(id, { name: editingGroupName.trim() });
    setEditingGroupId(null);
    setEditingGroupName('');
  };

  const handleDeleteGroupClick = async (grp) => {
    if (!window.confirm(`هل أنت متأكد من حذف المجموعة "${grp.name}"؟`)) return;
    await onDeleteGroup(grp.id);
  };

  const handleAddProject = async (e) => {
    e.preventDefault();
    if (!projName.trim()) return;
    await onCreateProject({
      name: projName.trim(),
      groupId: projGroupId ? Number(projGroupId) : null,
    });
    setProjName('');
    setProjGroupId('');
  };

  const handleSaveProjEdit = async (id) => {
    if (!editingProjName.trim()) return;
    await onUpdateProject(id, {
      name: editingProjName.trim(),
      groupId: editingProjGroupId ? Number(editingProjGroupId) : null,
    });
    setEditingProjId(null);
  };

  const handleDeleteProjClick = async (proj) => {
    if (!window.confirm(`هل أنت متأكد من حذف المشروع "${proj.name}"؟`)) return;
    await onDeleteProject(proj.id);
  };

  const handleRemoveProjFromGroup = async (proj) => {
    if (!window.confirm(`هل تريد إزالة المشروع "${proj.name}" من هذه المجموعة؟`)) return;
    await onAssignProjectToGroup(null, proj.id);
  };

  const handleRemoveLeaderClick = async (grp, leaderId) => {
    if (!window.confirm(`هل تريد إزالة "${getEmployeeName(leaderId)}" من قيادة المجموعة "${grp.name}"؟`)) return;
    await onRemoveTeamLeaderFromGroup(grp.id, leaderId);
  };

  const handleRemoveRepClick = async (grp, repId) => {
    if (!window.confirm(`هل تريد إزالة "${getEmployeeName(repId)}" من موظفي المجموعة "${grp.name}"؟`)) return;
    await onRemoveSalesRepFromGroup(grp.id, repId);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Section 1: Groups Management */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderRadius: '12px',
          border: '1px solid var(--border-color)',
          padding: '20px 24px',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div style={{ marginBottom: '16px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Layers size={20} color="var(--primary)" />
            <span>إدارة المجموعات (Groups)</span>
          </h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '4px 0 0' }}>
            أنشئ مجموعة وحدد التيم ليدرز والموظفين التابعين لها مباشرة — وترث المشاريع نفس التيم ليدر والموظفين تلقائياً
          </p>
        </div>

        {/* Dedicated Group Creation Card */}
        <form
          onSubmit={handleAddGroup}
          style={{
            padding: '18px 20px',
            borderRadius: '12px',
            backgroundColor: 'var(--bg-app)',
            border: '1px solid var(--border-color)',
            marginBottom: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px', alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                اسم المجموعة *
              </label>
              <input
                type="text"
                required
                placeholder="مثال: SidiAbdelRahman Group"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontFamily: 'inherit',
                  fontSize: '0.86rem',
                }}
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ borderRadius: '8px', padding: '10px 20px', height: '42px', justifyContent: 'center' }}>
              <FolderPlus size={17} />
              <span>إنشاء المجموعة</span>
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
            {/* Select Team Leaders */}
            <div style={{ backgroundColor: 'var(--bg-surface)', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Shield size={15} color="#4154f1" />
                <span>تعيين قادة الفريق (Team Leaders)</span>
              </div>
              {teamLeadersList.length === 0 ? (
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  لا يوجد موظفون بدور TeamLeader حالياً (أضفهم من صفحة "إنشاء حساب موظف").
                </div>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {teamLeadersList.map((tl) => {
                    const selected = newGroupLeaderIds.includes(tl.id);
                    return (
                      <button
                        key={tl.id}
                        type="button"
                        onClick={() => toggleNewLeader(tl.id)}
                        style={{
                          padding: '5px 12px',
                          borderRadius: '999px',
                          border: `1px solid ${selected ? '#4154f1' : 'var(--border-color)'}`,
                          backgroundColor: selected ? '#eef2ff' : 'var(--bg-app)',
                          color: selected ? '#4154f1' : 'var(--text-secondary)',
                          fontWeight: selected ? 700 : 500,
                          fontSize: '0.78rem',
                          fontFamily: 'inherit',
                          cursor: 'pointer',
                        }}
                      >
                        {selected ? '✓ ' : '+ '}
                        {tl.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Select Sales Reps */}
            <div style={{ backgroundColor: 'var(--bg-surface)', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Users size={15} color="#10b981" />
                <span>تعيين الموظفين (Sales Reps)</span>
              </div>
              {salesRepsList.length === 0 ? (
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  لا يوجد موظفون بدور SalesRep حالياً (أضفهم من صفحة "إنشاء حساب موظف").
                </div>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {salesRepsList.map((sr) => {
                    const selected = newGroupRepIds.includes(sr.id);
                    return (
                      <button
                        key={sr.id}
                        type="button"
                        onClick={() => toggleNewRep(sr.id)}
                        style={{
                          padding: '5px 12px',
                          borderRadius: '999px',
                          border: `1px solid ${selected ? '#10b981' : 'var(--border-color)'}`,
                          backgroundColor: selected ? '#ecfdf5' : 'var(--bg-app)',
                          color: selected ? '#059669' : 'var(--text-secondary)',
                          fontWeight: selected ? 700 : 500,
                          fontSize: '0.78rem',
                          fontFamily: 'inherit',
                          cursor: 'pointer',
                        }}
                      >
                        {selected ? '✓ ' : '+ '}
                        {sr.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </form>

        {groups.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', backgroundColor: 'var(--bg-app)', borderRadius: '8px', fontSize: '0.85rem' }}>
            لا توجد مجموعات بعد. أضف أول مجموعة من الأعلى.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
            {groups.map((grp) => {
              const groupProjects = projects.filter((p) => p.groupId === grp.id);
              const availableProjects = projects.filter((p) => p.groupId !== grp.id);
              const assignedLeaders = grp.teamLeadersIds || [];
              const availableLeaders = teamLeadersList.filter((tl) => !assignedLeaders.includes(tl.id));
              const assignedReps = grp.employeesIds || [];
              const availableReps = salesRepsList.filter((sr) => !assignedReps.includes(sr.id));
              const isEditing = editingGroupId === grp.id;

              return (
                <div
                  key={grp.id}
                  style={{
                    padding: '18px',
                    borderRadius: '12px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-app)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                  }}
                >
                  {/* Group Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                    {isEditing ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: 1 }}>
                        <input
                          type="text"
                          value={editingGroupName}
                          onChange={(e) => setEditingGroupName(e.target.value)}
                          style={{
                            flex: 1,
                            padding: '6px 10px',
                            borderRadius: '6px',
                            border: '1px solid var(--primary)',
                            fontFamily: 'inherit',
                            fontSize: '0.85rem',
                          }}
                        />
                        <button
                          onClick={() => handleSaveGroupEdit(grp.id)}
                          title="حفظ"
                          style={{ background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: '6px', padding: '6px', cursor: 'pointer', display: 'inline-flex' }}
                        >
                          <Check size={14} />
                        </button>
                        <button
                          onClick={() => setEditingGroupId(null)}
                          title="إلغاء"
                          style={{ background: '#e5e7eb', color: '#374151', border: 'none', borderRadius: '6px', padding: '6px', cursor: 'pointer', display: 'inline-flex' }}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-primary)' }}>
                          {grp.name}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <button
                            onClick={() => {
                              setEditingGroupId(grp.id);
                              setEditingGroupName(grp.name);
                            }}
                            title="تعديل المجموعة"
                            style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', padding: '4px' }}
                          >
                            <Pencil size={15} />
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => handleDeleteGroupClick(grp)}
                              title="حذف المجموعة"
                              style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  {/* 1. Team Leaders in Group */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Shield size={13} color="#4154f1" />
                      <span>قادة الفريق (Team Leaders):</span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {assignedLeaders.length === 0 ? (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>لم يتم تعيين Team Leader</span>
                      ) : (
                        assignedLeaders.map((id) => (
                          <span
                            key={id}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '3px 10px',
                              borderRadius: '999px',
                              backgroundColor: '#eef2ff',
                              color: '#4154f1',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                            }}
                          >
                            <span>{getEmployeeName(id)}</span>
                            <button
                              onClick={() => handleRemoveLeaderClick(grp, id)}
                              title="إزالة التيم ليدر"
                              style={{ background: 'none', border: 'none', color: '#4154f1', cursor: 'pointer', display: 'inline-flex', padding: 0 }}
                            >
                              <X size={13} />
                            </button>
                          </span>
                        ))
                      )}
                    </div>
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) onAssignTeamLeadersToGroup(grp.id, [e.target.value]);
                      }}
                      style={{
                        padding: '6px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-secondary)',
                        fontFamily: 'inherit',
                        fontSize: '0.78rem',
                      }}
                    >
                      <option value="">
                        {availableLeaders.length > 0 ? '+ تعيين Team Leader للجروب...' : 'لا يوجد Team Leaders متاحين (أنشئ حساباً بدور TeamLeader)'}
                      </option>
                      {availableLeaders.map((tl) => (
                        <option key={tl.id} value={tl.id}>
                          {tl.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 2. Sales Reps in Group */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Users size={13} color="#10b981" />
                      <span>الموظفون (Sales Reps):</span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {assignedReps.length === 0 ? (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>لا يوجد موظفون في الجروب</span>
                      ) : (
                        assignedReps.map((id) => (
                          <span
                            key={id}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '3px 10px',
                              borderRadius: '999px',
                              backgroundColor: '#ecfdf5',
                              color: '#059669',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                            }}
                          >
                            <span>{getEmployeeName(id)}</span>
                            <button
                              onClick={() => handleRemoveRepClick(grp, id)}
                              title="إزالة الموظف"
                              style={{ background: 'none', border: 'none', color: '#059669', cursor: 'pointer', display: 'inline-flex', padding: 0 }}
                            >
                              <X size={13} />
                            </button>
                          </span>
                        ))
                      )}
                    </div>
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) onAssignSalesRepsToGroup(grp.id, [e.target.value]);
                      }}
                      style={{
                        padding: '6px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-secondary)',
                        fontFamily: 'inherit',
                        fontSize: '0.78rem',
                      }}
                    >
                      <option value="">
                        {availableReps.length > 0 ? '+ إضافة موظف (SalesRep) للجروب...' : 'لا يوجد موظفو مبيعات متاحين'}
                      </option>
                      {availableReps.map((sr) => (
                        <option key={sr.id} value={sr.id}>
                          {sr.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 3. Projects in Group */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Building2 size={13} color="#ea580c" />
                      <span>المشاريع التابعة للمجموعة:</span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {groupProjects.length === 0 ? (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>لا توجد مشاريع في هذه المجموعة</span>
                      ) : (
                        groupProjects.map((p) => (
                          <span
                            key={p.id}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '3px 10px',
                              borderRadius: '999px',
                              backgroundColor: '#fff7ed',
                              color: '#ea580c',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                            }}
                          >
                            <span>{p.name}</span>
                            <button
                              onClick={() => handleRemoveProjFromGroup(p)}
                              title="إزالة من المجموعة"
                              style={{ background: 'none', border: 'none', color: '#ea580c', cursor: 'pointer', display: 'inline-flex', padding: 0 }}
                            >
                              <X size={13} />
                            </button>
                          </span>
                        ))
                      )}
                    </div>
                    {availableProjects.length > 0 && (
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) onAssignProjectToGroup(grp.id, Number(e.target.value));
                        }}
                        style={{
                          padding: '6px 10px',
                          borderRadius: '8px',
                          border: '1px solid var(--border-color)',
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--text-secondary)',
                          fontFamily: 'inherit',
                          fontSize: '0.78rem',
                        }}
                      >
                        <option value="">+ إضافة مشروع موجود للمجموعة...</option>
                        {availableProjects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 2: Add & List Projects */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderRadius: '12px',
          border: '1px solid var(--border-color)',
          padding: '20px 24px',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div style={{ marginBottom: '16px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Building2 size={20} color="var(--primary)" />
            <span>إضافة وإدارة المشاريع (Projects)</span>
          </h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '4px 0 0' }}>
            كل مشروع يرث التيم ليدرز والموظفين تلقائياً من المجموعة التابع لها
          </p>
        </div>

        {/* Add Project Form (Name + Group only) */}
        <form
          onSubmit={handleAddProject}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '10px',
            marginBottom: '20px',
            padding: '14px',
            borderRadius: '10px',
            backgroundColor: 'var(--bg-app)',
            border: '1px solid var(--border-color)',
          }}
        >
          <input
            type="text"
            required
            placeholder="اسم المشروع *"
            value={projName}
            onChange={(e) => setProjName(e.target.value)}
            style={{
              padding: '9px 12px',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-surface)',
              fontFamily: 'inherit',
              fontSize: '0.84rem',
            }}
          />
          <select
            value={projGroupId}
            onChange={(e) => setProjGroupId(e.target.value)}
            style={{
              padding: '9px 12px',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-surface)',
              fontFamily: 'inherit',
              fontSize: '0.84rem',
            }}
          >
            <option value="">بدون مجموعة (اختياري)</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-primary" style={{ borderRadius: '8px', justifyContent: 'center' }}>
            <Plus size={16} />
            <span>إضافة مشروع</span>
          </button>
        </form>

        {/* Projects Grid */}
        {projects.length === 0 ? (
          <div style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)', backgroundColor: 'var(--bg-app)', borderRadius: '8px', fontSize: '0.86rem' }}>
            لا توجد مشاريع مضافة بعد. أضف أول مشروع من النموذج أعلاه.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
              gap: '18px',
            }}
          >
            {projects.map((proj) => {
              const projLeads = leads.filter((l) => l.projectId === proj.id);
              const currentGroup = groups.find((g) => g.id === proj.groupId);
              const inheritedLeaders = currentGroup?.teamLeadersIds || [];
              const inheritedReps = currentGroup?.employeesIds || [];
              const isEditing = editingProjId === proj.id;

              return (
                <div
                  key={proj.id}
                  style={{
                    padding: '20px',
                    borderRadius: '12px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-surface)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '12px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <div
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '10px',
                          background: 'var(--primary-light)',
                          color: 'var(--primary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Building2 size={20} />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span
                          style={{
                            padding: '3px 10px',
                            borderRadius: '999px',
                            backgroundColor: 'var(--primary-light)',
                            color: 'var(--primary)',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                          }}
                        >
                          {projLeads.length} عميل
                        </span>
                        <button
                          onClick={() => {
                            setEditingProjId(proj.id);
                            setEditingProjName(proj.name);
                            setEditingProjGroupId(proj.groupId || '');
                          }}
                          title="تعديل المشروع"
                          style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', padding: '4px' }}
                        >
                          <Pencil size={15} />
                        </button>
                        {isAdmin && (
                          <button
                            onClick={() => handleDeleteProjClick(proj)}
                            title="حذف المشروع"
                            style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditing ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '10px' }}>
                        <input
                          type="text"
                          value={editingProjName}
                          onChange={(e) => setEditingProjName(e.target.value)}
                          style={{
                            padding: '7px 10px',
                            borderRadius: '6px',
                            border: '1px solid var(--primary)',
                            fontFamily: 'inherit',
                            fontSize: '0.85rem',
                          }}
                        />
                        <select
                          value={editingProjGroupId}
                          onChange={(e) => setEditingProjGroupId(e.target.value)}
                          style={{
                            padding: '7px 10px',
                            borderRadius: '6px',
                            border: '1px solid var(--border-color)',
                            fontFamily: 'inherit',
                            fontSize: '0.82rem',
                          }}
                        >
                          <option value="">بدون مجموعة</option>
                          {groups.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name}
                            </option>
                          ))}
                        </select>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            onClick={() => handleSaveProjEdit(proj.id)}
                            className="btn btn-primary btn-sm"
                            style={{ flex: 1, justifyContent: 'center' }}
                          >
                            <Check size={14} /> حفظ
                          </button>
                          <button
                            onClick={() => setEditingProjId(null)}
                            className="btn btn-secondary btn-sm"
                            style={{ flex: 1, justifyContent: 'center' }}
                          >
                            <X size={14} /> إلغاء
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 10px' }}>
                          {proj.name}
                        </h4>

                        <div style={{ marginBottom: '12px' }}>
                          <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                            المجموعة:
                          </label>
                          <select
                            value={proj.groupId || ''}
                            onChange={(e) => onAssignProjectToGroup(e.target.value ? Number(e.target.value) : null, proj.id)}
                            style={{
                              width: '100%',
                              padding: '6px 10px',
                              borderRadius: '8px',
                              border: '1px solid var(--border-color)',
                              backgroundColor: 'var(--bg-app)',
                              color: currentGroup ? 'var(--primary)' : 'var(--text-secondary)',
                              fontWeight: currentGroup ? 700 : 500,
                              fontFamily: 'inherit',
                              fontSize: '0.8rem',
                            }}
                          >
                            <option value="">بدون مجموعة</option>
                            {groups.map((g) => (
                              <option key={g.id} value={g.id}>
                                {g.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Inherited Team Leaders & Sales Reps from Group */}
                        <div
                          style={{
                            padding: '10px 12px',
                            borderRadius: '8px',
                            backgroundColor: 'var(--bg-app)',
                            border: '1px solid var(--border-light)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '6px',
                            fontSize: '0.76rem',
                          }}
                        >
                          <div>
                            <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>التيم ليدر (موروث): </span>
                            <strong style={{ color: '#4154f1' }}>
                              {inheritedLeaders.length > 0
                                ? inheritedLeaders.map(getEmployeeName).join('، ')
                                : 'غير محدد'}
                            </strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>الموظفون (موروث): </span>
                            <strong style={{ color: '#059669' }}>
                              {inheritedReps.length > 0
                                ? inheritedReps.map(getEmployeeName).join('، ')
                                : 'لا يوجد'}
                            </strong>
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ width: '100%', justifyContent: 'center' }}
                    onClick={() => onFilterProject(proj.id)}
                  >
                    <span>عرض عملاء هذا المشروع</span>
                    <ArrowUpRight size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
