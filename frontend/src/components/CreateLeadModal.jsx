import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  UserPlus, 
  ShieldAlert, 
  ChevronDown,
  Search
} from 'lucide-react';
import { STATUS, TYPE_LEAD, ROLE_LABELS, ROLES } from '../types/crmConstants';
import PhoneCountryInput from './PhoneCountryInput';

export default function CreateLeadModal({ 
  projects, 
  channels, 
  employees, 
  existingLeads,
  currentUser,
  onClose, 
  onCreate 
}) {
  const userRole = Number(currentUser?.role);
  const isSalesRep = userRole === ROLES.SalesRep;
  const isMarketer = userRole === ROLES.Marketer;

  const [formData, setFormData] = useState({
    name: '',
    phoneNumber: '',
    projectId: projects[0]?.id || '',
    channelId: channels[0]?.id || '',
    employeeId: isSalesRep ? (currentUser?.id || '') : '',
    budget: '',
    status: STATUS.FreshLead,
    typeLead: TYPE_LEAD.Rent
  });

  const [employeeSearch, setEmployeeSearch] = useState('');
  const [empDropdownOpen, setEmpDropdownOpen] = useState(false);
  const empDropdownRef = useRef(null);
  const empSearchRef = useRef(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleOutside = (e) => {
      if (empDropdownRef.current && !empDropdownRef.current.contains(e.target)) {
        setEmpDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (empDropdownOpen && empSearchRef.current) {
      empSearchRef.current.focus();
    }
  }, [empDropdownOpen]);

  const selectedProjectObj = projects.find((p) => Number(p.id) === Number(formData.projectId));
  const projectMemberIds = new Set([
    ...(selectedProjectObj?.employeesIds || []),
    ...(selectedProjectObj?.teamLeadersIds || []),
  ]);
  const projectEmployees = selectedProjectObj
    ? employees.filter(
        (emp) =>
          projectMemberIds.has(emp.id) ||
          (selectedProjectObj.groupId && Number(emp.groupId) === Number(selectedProjectObj.groupId))
      )
    : employees;

  const selectedEmpObj = projectEmployees.find((e) => e.id === formData.employeeId);

  const filteredEmployees = projectEmployees.filter((emp) => {
    if (!employeeSearch.trim()) return true;
    const q = employeeSearch.toLowerCase().trim();
    return (
      (emp.name || '').toLowerCase().includes(q) ||
      (emp.email || '').toLowerCase().includes(q)
    );
  });

  // Live duplicate detection
  const cleanPhone = (formData.phoneNumber || '').trim().replace(/\s+/g, '');
  const duplicateMatch = cleanPhone.length >= 7 
    ? existingLeads.find(l => (l.phoneNumber || '').trim().replace(/\s+/g, '') === cleanPhone)
    : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!formData.name.trim()) {
      setError('يرجى إدخال اسم العميل');
      return;
    }
    if (!formData.phoneNumber.trim()) {
      setError('يرجى إدخال رقم الهاتف');
      return;
    }
    if (!formData.projectId) {
      setError('يرجى اختيار المشروع العقاري');
      return;
    }
    if (!formData.channelId) {
      setError('يرجى اختيار قناة الجلب (Channel)');
      return;
    }
    if (formData.typeLead === '' || formData.typeLead === null || formData.typeLead === undefined) {
      setError('يرجى اختيار نوع الطلب');
      return;
    }
    if (!isSalesRep && !isMarketer && !formData.employeeId) {
      setError('يرجى إسناد العميل لمسؤول مبيعات');
      return;
    }

    const resolvedEmployeeId = isSalesRep
      ? (currentUser?.id || '')
      : isMarketer
      ? (formData.employeeId || currentUser?.id || '')
      : formData.employeeId;

    try {
      setSubmitting(true);
      await onCreate({
        ...formData,
        employeeId: resolvedEmployeeId,
      });
      onClose();
    } catch (err) {
      const msg = err?.message || 'تعذر إنشاء العميل، يرجى التحقق من البيانات';
      if (msg.includes('مراجعة') || msg.includes('تكرار')) {
        onClose();
        return;
      }
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="modal-content" 
        style={{ maxWidth: '740px', width: '95vw' }} 
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'var(--bg-app)',
          borderRadius: 'var(--radius-xl) var(--radius-xl) 0 0'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'var(--primary-gradient)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff'
            }}>
              <UserPlus size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                إضافة عميل جديد (Create Lead)
              </h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                تسجيل العميل في مسار المبيعات وتعيين مسؤول
              </span>
            </div>
          </div>
          <button className="btn-icon" onClick={onClose} style={{ borderRadius: '50%' }}>
            <X size={18} />
          </button>
        </div>

        {/* Live Duplicate Warning */}
        {duplicateMatch && (
          <div style={{
            margin: '16px 24px 0',
            padding: '12px 16px',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px dashed #ef4444',
            borderRadius: 'var(--radius-md)',
            color: '#dc2626',
            fontSize: '0.82rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '8px'
          }}>
            <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>تنبيه تكرار:</strong> هذا الرقم مسجل بالفعل للعميل (<strong>{duplicateMatch.name}</strong>) في مشروع ({duplicateMatch.projectName}). سيتم وسم العميل كـ "مكرر" في النظام.
            </div>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ padding: '26px 32px' }}>
          {error && (
            <div style={{
              padding: '10px',
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              color: '#ef4444',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
              marginBottom: '16px',
              fontWeight: 600
            }}>
              {error}
            </div>
          )}

          <div className="grid-cols-2">
            {/* Customer Name */}
            <div className="form-group">
              <label className="form-label">اسم العميل *</label>
              <input
                id="input-create-lead-name"
                type="text"
                required
                className="form-input"
                placeholder="مثال: أحمد عبد الله"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            {/* Phone */}
            <div className="form-group">
              <label className="form-label">هاتف التواصل *</label>
              <PhoneCountryInput
                id="input-create-lead-phone"
                value={formData.phoneNumber}
                onChange={(val) => setFormData((prev) => ({ ...prev, phoneNumber: val }))}
              />
            </div>
          </div>

          <div className="grid-cols-2">
            {/* Project */}
            <div className="form-group">
              <label className="form-label">المشروع العقاري *</label>
              <select
                id="select-create-lead-project"
                required
                className="form-select"
                value={formData.projectId}
                onChange={(e) => {
                  const nextProjId = e.target.value;
                  setFormData((prev) => ({
                    ...prev,
                    projectId: nextProjId,
                    employeeId: isSalesRep ? prev.employeeId : '',
                  }));
                }}
              >
                <option value="">-- اختر المشروع --</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            {/* Acquisition Channel */}
            <div className="form-group">
              <label className="form-label">قناة الجلب (Source) *</label>
              <select
                id="select-create-lead-channel"
                required
                className="form-select"
                value={formData.channelId}
                onChange={(e) => setFormData({ ...formData, channelId: e.target.value })}
              >
                <option value="">-- اختر القناة --</option>
                {channels.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid-cols-2">
            {/* Lead Type */}
            <div className="form-group">
              <label className="form-label">نوع الطلب *</label>
              <select
                id="select-create-lead-type"
                required
                className="form-select"
                value={formData.typeLead}
                onChange={(e) => setFormData({ ...formData, typeLead: Number(e.target.value) })}
              >
                <option value={TYPE_LEAD.Sale}>شراء (Sale)</option>
                <option value={TYPE_LEAD.Rent}>إيجار (Rent)</option>
              </select>
            </div>

            {/* Budget */}
            <div className="form-group">
              <label className="form-label">الميزانية المقترحة (ج.م) (اختياري)</label>
              <input
                id="input-create-lead-budget"
                type="number"
                className="form-input"
                placeholder="مثال: 4500000"
                value={formData.budget}
                onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
              />
            </div>
          </div>

          {/* Assigned Sales Rep (hidden for SalesRep; optional auto-self for Marketer; required for Admin/TeamLeader) */}
          {!isSalesRep && (
            <div className="form-group" ref={empDropdownRef} style={{ position: 'relative' }}>
              <label className="form-label">
                {isMarketer
                  ? 'إسناد لمسؤول مبيعات (اختياري - عند عدم الاختيار يُسنَد لك)'
                  : 'إسناد لمسؤول مبيعات (Sales Rep) *'}
              </label>
              <button
                id="select-create-lead-employee"
                type="button"
                onClick={() => setEmpDropdownOpen((p) => !p)}
                style={{
                  width: '100%',
                  height: '44px',
                  padding: '0 14px',
                  borderRadius: '10px',
                  border: `1.5px solid ${empDropdownOpen ? 'var(--primary)' : 'var(--border-color)'}`,
                  boxShadow: empDropdownOpen ? '0 0 0 3px var(--primary-light)' : 'none',
                  backgroundColor: 'var(--bg-surface)',
                  color: selectedEmpObj ? 'var(--text-primary)' : 'var(--text-muted)',
                  fontFamily: 'inherit',
                  fontSize: '0.88rem',
                  fontWeight: selectedEmpObj ? 600 : 400,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                }}
              >
                <span>
                  {selectedEmpObj
                    ? selectedEmpObj.name
                    : isMarketer
                    ? 'بدون إسناد (سيتم إسناده لك تلقائياً)'
                    : '-- اختر مسؤول المبيعات --'}
                </span>
              <ChevronDown
                size={16}
                style={{
                  color: 'var(--text-muted)',
                  transform: empDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.15s ease',
                }}
              />
            </button>

            {empDropdownOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: '76px',
                  left: 0,
                  right: 0,
                  backgroundColor: 'var(--bg-surface)',
                  borderRadius: '12px',
                  border: '1.5px solid var(--primary)',
                  boxShadow: '0 14px 32px rgba(15, 23, 42, 0.16)',
                  zIndex: 1200,
                  overflow: 'hidden',
                }}
              >
                <div style={{ padding: '10px', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
                  <div style={{ position: 'relative' }}>
                    <Search
                      size={15}
                      style={{
                        position: 'absolute',
                        right: '10px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--primary)',
                      }}
                    />
                    <input
                      ref={empSearchRef}
                      type="text"
                      placeholder="بحث عن موظف..."
                      value={employeeSearch}
                      onChange={(e) => setEmployeeSearch(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 34px 8px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--primary)',
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        fontFamily: 'inherit',
                        fontSize: '0.84rem',
                        outline: 'none',
                      }}
                    />
                  </div>
                </div>

                <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                  {isMarketer && (
                    <button
                      type="button"
                      onClick={() => {
                        setFormData({ ...formData, employeeId: '' });
                        setEmpDropdownOpen(false);
                        setEmployeeSearch('');
                      }}
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        border: 'none',
                        borderBottom: '1px solid var(--border-light)',
                        backgroundColor: !formData.employeeId ? 'var(--primary-light)' : 'transparent',
                        color: 'var(--text-secondary)',
                        textAlign: 'right',
                        fontFamily: 'inherit',
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                      }}
                    >
                      بدون إسناد (سيتم إسناده لك تلقائياً)
                    </button>
                  )}

                  {filteredEmployees.length === 0 ? (
                    <div style={{ padding: '14px', textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      لا يوجد موظف مطابق للبحث
                    </div>
                  ) : (
                    filteredEmployees.map((emp) => {
                      const isSel = formData.employeeId === emp.id;
                      return (
                        <button
                          key={emp.id}
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, employeeId: emp.id });
                            setEmpDropdownOpen(false);
                            setEmployeeSearch('');
                          }}
                          style={{
                            width: '100%',
                            padding: '10px 14px',
                            border: 'none',
                            borderBottom: '1px solid var(--border-light)',
                            backgroundColor: isSel ? 'var(--primary-light)' : 'transparent',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            textAlign: 'right',
                            fontFamily: 'inherit',
                            fontSize: '0.85rem',
                            fontWeight: isSel ? 700 : 500,
                            color: 'var(--text-primary)',
                            cursor: 'pointer',
                          }}
                        >
                          <span>{emp.name}</span>
                          <span style={{ fontSize: '0.74rem', color: 'var(--primary)', fontWeight: 600 }}>
                            {ROLE_LABELS[emp.role] || ''}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '12px', marginTop: '20px' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
              إلغاء
            </button>
            <button id="btn-submit-create-lead" type="submit" className="btn btn-primary" disabled={submitting}>
              <UserPlus size={16} />
              <span>{submitting ? 'جاري الإضافة...' : 'إضافة العميل للمسار'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
