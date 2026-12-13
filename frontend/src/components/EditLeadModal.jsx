import React, { useState, useRef, useEffect } from 'react';
import { X, Pencil, Search, ChevronDown, CheckCircle } from 'lucide-react';
import { TYPE_LEAD, ROLE_LABELS, ROLES } from '../types/crmConstants';
import PhoneCountryInput from './PhoneCountryInput';

export default function EditLeadModal({
  lead,
  projects = [],
  channels = [],
  employees = [],
  currentUser,
  onClose,
  onSave,
}) {
  const userRole = Number(currentUser?.role);
  const isSalesRep = userRole === ROLES.SalesRep;

  const [formData, setFormData] = useState({
    name: lead?.name || '',
    phoneNumber: lead?.phoneNumber || '',
    projectId: lead?.projectId || projects[0]?.id || '',
    channelId: lead?.channelId || channels[0]?.id || '',
    employeeId: lead?.employeeId || '',
    budget: lead?.budget ?? '',
    typeLead: Number(lead?.typeLead ?? TYPE_LEAD.Sale),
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

  if (!lead) return null;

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
      setError('يرجى اختيار قناة الجلب');
      return;
    }

    try {
      setSubmitting(true);
      await onSave(lead.id, {
        name: formData.name.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        projectId: Number(formData.projectId),
        channelId: Number(formData.channelId),
        employeeId: formData.employeeId || null,
        budget: formData.budget === '' ? null : Number(formData.budget),
        typeLead: Number(formData.typeLead),
      });

      onClose();
    } catch (err) {
      setError(err?.message || 'حدث خطأ أثناء حفظ التعديلات');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxWidth: '720px', width: '95vw' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-app)',
            borderRadius: 'var(--radius-xl) var(--radius-xl) 0 0',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'var(--primary-gradient)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
              }}
            >
              <Pencil size={17} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                تعديل بيانات العميل (Edit Lead)
              </h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {lead.name} — {lead.phoneNumber}
              </span>
            </div>
          </div>
          <button className="btn-icon" onClick={onClose} style={{ borderRadius: '50%' }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '24px 28px' }}>
          {error && (
            <div
              style={{
                padding: '10px',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                color: '#ef4444',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.85rem',
                marginBottom: '16px',
                fontWeight: 600,
              }}
            >
              {error}
            </div>
          )}

          <div className="grid-cols-2">
            <div className="form-group">
              <label className="form-label">اسم العميل *</label>
              <input
                type="text"
                required
                className="form-input"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">هاتف التواصل *</label>
              <PhoneCountryInput
                value={formData.phoneNumber}
                onChange={(val) => setFormData((prev) => ({ ...prev, phoneNumber: val }))}
              />
            </div>
          </div>

          <div className="grid-cols-2">
            <div className="form-group">
              <label className="form-label">المشروع العقاري *</label>
              <select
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
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">قناة الجلب (Source) *</label>
              <select
                required
                className="form-select"
                value={formData.channelId}
                onChange={(e) => setFormData({ ...formData, channelId: e.target.value })}
              >
                <option value="">-- اختر القناة --</option>
                {channels.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid-cols-2">
            <div className="form-group">
              <label className="form-label">نوع الطلب *</label>
              <select
                required
                className="form-select"
                value={formData.typeLead}
                onChange={(e) => setFormData({ ...formData, typeLead: Number(e.target.value) })}
              >
                <option value={TYPE_LEAD.Sale}>شراء (Sale)</option>
                <option value={TYPE_LEAD.Rent}>إيجار (Rent)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">الميزانية المقترحة (ج.م) (اختياري)</label>
              <input
                type="number"
                className="form-input"
                placeholder="مثال: 4500000"
                value={formData.budget}
                onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
              />
            </div>
          </div>

          {!isSalesRep && (
            <div className="form-group" ref={empDropdownRef} style={{ position: 'relative' }}>
                <label className="form-label">إسناد لمسؤول مبيعات</label>
                <button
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
                  <span>{selectedEmpObj ? selectedEmpObj.name : 'بدون إسناد'}</span>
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

                    <div style={{ maxHeight: '180px', overflowY: 'auto' }}>
                      {filteredEmployees.map((emp) => {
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
                      })}
                    </div>
                  </div>
                )}
              </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
              إلغاء
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <CheckCircle size={16} />
              <span>{submitting ? 'جاري الحفظ...' : 'حفظ التعديلات'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
