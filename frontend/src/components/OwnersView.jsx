import React, { useState } from 'react';
import { UserSquare2, Plus, Pencil, Trash2, Check, X, Phone, User } from 'lucide-react';
import { ROLES } from '../types/crmConstants';
import PhoneCountryInput from './PhoneCountryInput';

export default function OwnersView({
  owners = [],
  employees = [],
  currentUser,
  onCreateOwner,
  onUpdateOwner,
  onDeleteOwner
}) {
  const isAdmin = currentUser && Number(currentUser.role) === ROLES.Admin;
  const [name, setName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmployeeId, setEditEmployeeId] = useState('');
  const [error, setError] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim() || !phoneNumber.trim()) {
      setError('يرجى إدخال اسم المالك ورقم الهاتف.');
      return;
    }
    setError('');
    try {
      await onCreateOwner({
        name: name.trim(),
        phoneNumber: phoneNumber.trim(),
        employeeId: employeeId || null,
      });
      setName('');
      setPhoneNumber('');
      setEmployeeId('');
    } catch (err) {
      setError(err.message || 'تعذر إضافة المالك');
    }
  };

  const handleSaveEdit = async (id) => {
    if (!editName.trim() || !editPhone.trim()) return;
    setError('');
    try {
      await onUpdateOwner(id, {
        name: editName.trim(),
        phoneNumber: editPhone.trim(),
        employeeId: editEmployeeId || null,
      });
      setEditingId(null);
    } catch (err) {
      setError(err.message || 'تعذر تعديل بيانات المالك');
    }
  };

  const handleDelete = async (owner) => {
    if (!window.confirm(`هل أنت متأكد من حذف المالك "${owner.name}"؟`)) return;
    setError('');
    try {
      await onDeleteOwner(owner.id);
    } catch (err) {
      setError(err.message || 'تعذر حذف المالك');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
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
            <UserSquare2 size={20} color="var(--primary)" />
            <span>إدارة الملاك (Owners)</span>
          </h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '4px 0 0' }}>
            ملاك الوحدات العقارية والموظف المسؤول عن كل مالك
          </p>
        </div>

        {error && (
          <div style={{ padding: '10px 12px', borderRadius: '8px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', fontSize: '0.82rem', marginBottom: '14px' }}>
            {error}
          </div>
        )}

        {isAdmin && (
          <form
            onSubmit={handleAdd}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '12px',
              alignItems: 'start',
              padding: '16px',
              borderRadius: '10px',
              backgroundColor: 'var(--bg-app)',
              border: '1px solid var(--border-color)',
              marginBottom: '20px',
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '5px' }}>اسم المالك *</label>
              <input
                type="text"
                required
                placeholder="مثال: أ/ حسام الدين"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  width: '100%',
                  height: '46px',
                  padding: '0 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-surface)',
                  fontFamily: 'inherit',
                  fontSize: '0.85rem',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '5px' }}>رقم الهاتف *</label>
              <PhoneCountryInput
                id="owner-phone-input"
                value={phoneNumber}
                onChange={setPhoneNumber}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '5px' }}>الموظف المسؤول (اختياري)</label>
              <select
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                style={{
                  width: '100%',
                  height: '46px',
                  padding: '0 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-surface)',
                  fontFamily: 'inherit',
                  fontSize: '0.85rem',
                }}
              >
                <option value="">بدون موظف</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ paddingTop: '23px' }}>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', height: '46px', borderRadius: '10px', justifyContent: 'center' }}>
                <Plus size={16} />
                <span>إضافة مالك</span>
              </button>
            </div>
          </form>
        )}

        {owners.length === 0 ? (
          <div style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)', backgroundColor: 'var(--bg-app)', borderRadius: '8px', fontSize: '0.86rem' }}>
            لا يوجد ملاك مضافين بعد.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
            {owners.map((owner) => {
              const isEditing = editingId === owner.id;
              return (
                <div
                  key={owner.id}
                  style={{
                    padding: '18px',
                    borderRadius: '12px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-surface)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  {isEditing ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="اسم المالك"
                        style={{ padding: '7px 10px', borderRadius: '6px', border: '1px solid var(--primary)', fontFamily: 'inherit', fontSize: '0.84rem' }}
                      />
                      <input
                        type="tel"
                        dir="ltr"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        placeholder="رقم الهاتف"
                        style={{ padding: '7px 10px', borderRadius: '6px', border: '1px solid var(--border-color)', fontFamily: 'inherit', fontSize: '0.84rem' }}
                      />
                      <select
                        value={editEmployeeId}
                        onChange={(e) => setEditEmployeeId(e.target.value)}
                        style={{ padding: '7px 10px', borderRadius: '6px', border: '1px solid var(--border-color)', fontFamily: 'inherit', fontSize: '0.82rem' }}
                      >
                        <option value="">بدون موظف</option>
                        {employees.map((emp) => (
                          <option key={emp.id} value={emp.id}>
                            {emp.name}
                          </option>
                        ))}
                      </select>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button onClick={() => handleSaveEdit(owner.id)} className="btn btn-primary btn-sm" style={{ flex: 1, justifyContent: 'center' }}>
                          <Check size={14} /> حفظ
                        </button>
                        <button onClick={() => setEditingId(null)} className="btn btn-secondary btn-sm" style={{ flex: 1, justifyContent: 'center' }}>
                          <X size={14} /> إلغاء
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: '38px', height: '38px', borderRadius: '10px', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                            {owner.name?.[0] || 'م'}
                          </div>
                          <span style={{ fontWeight: 800, fontSize: '0.96rem', color: 'var(--text-primary)' }}>
                            {owner.name}
                          </span>
                        </div>
                        {isAdmin && (
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button
                              onClick={() => {
                                setEditingId(owner.id);
                                setEditName(owner.name);
                                setEditPhone(owner.phoneNumber);
                                setEditEmployeeId(owner.employeeId || '');
                              }}
                              title="تعديل المالك"
                              style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', padding: '4px' }}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              onClick={() => handleDelete(owner)}
                              title="حذف المالك"
                              style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        )}
                      </div>

                      <div style={{ padding: '10px 12px', borderRadius: '8px', backgroundColor: 'var(--bg-app)', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.8rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
                          <Phone size={14} />
                          <span dir="ltr">{owner.phoneNumber}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
                          <User size={14} />
                          <span>المسؤول: {owner.employeeName || 'غير محدد'}</span>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
