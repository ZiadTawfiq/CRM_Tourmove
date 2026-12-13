import React, { useState } from 'react';
import { XCircle, Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import { ROLES } from '../types/crmConstants';

export default function CancellationReasonsView({
  reasons = [],
  currentUser,
  onCreateReason,
  onUpdateReason,
  onDeleteReason
}) {
  const isAdmin = currentUser && Number(currentUser.role) === ROLES.Admin;
  const [reasonText, setReasonText] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [error, setError] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!reasonText.trim()) return;
    setError('');
    try {
      await onCreateReason({ reason: reasonText.trim() });
      setReasonText('');
    } catch (err) {
      setError(err.message || 'تعذر إضافة سبب الإلغاء');
    }
  };

  const handleSaveEdit = async (id) => {
    if (!editingText.trim()) return;
    setError('');
    try {
      await onUpdateReason(id, { reason: editingText.trim() });
      setEditingId(null);
      setEditingText('');
    } catch (err) {
      setError(err.message || 'تعذر تعديل سبب الإلغاء');
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`هل أنت متأكد من حذف سبب الإلغاء "${item.reason}"؟`)) return;
    setError('');
    try {
      await onDeleteReason(item.id);
    } catch (err) {
      setError(err.message || 'تعذر حذف سبب الإلغاء');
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
            <XCircle size={20} color="#ef4444" />
            <span>أسباب الإلغاء (Cancellation Reasons)</span>
          </h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '4px 0 0' }}>
            الأسباب المعتمدة التي يختارها مسؤول المبيعات عند تحويل العميل إلى حالة ملغي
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
              display: 'flex',
              gap: '10px',
              flexWrap: 'wrap',
              padding: '14px',
              borderRadius: '10px',
              backgroundColor: 'var(--bg-app)',
              border: '1px solid var(--border-color)',
              marginBottom: '20px',
            }}
          >
            <input
              type="text"
              required
              placeholder="اكتب سبب الإلغاء (مثال: الميزانية غير مناسبة) *"
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              style={{
                flex: 1,
                minWidth: '240px',
                padding: '9px 14px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontFamily: 'inherit',
                fontSize: '0.85rem',
              }}
            />
            <button type="submit" className="btn btn-primary" style={{ borderRadius: '8px', padding: '9px 18px' }}>
              <Plus size={16} />
              <span>إضافة سبب</span>
            </button>
          </form>
        )}

        {reasons.length === 0 ? (
          <div style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)', backgroundColor: 'var(--bg-app)', borderRadius: '8px', fontSize: '0.86rem' }}>
            لا توجد أسباب إلغاء مضافة بعد.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {reasons.map((item, idx) => {
              const isEditing = editingId === item.id;
              return (
                <div
                  key={item.id}
                  style={{
                    padding: '14px 18px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-surface)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                  }}
                >
                  {isEditing ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
                      <input
                        type="text"
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        style={{
                          flex: 1,
                          padding: '7px 10px',
                          borderRadius: '6px',
                          border: '1px solid var(--primary)',
                          fontFamily: 'inherit',
                          fontSize: '0.85rem',
                        }}
                      />
                      <button
                        onClick={() => handleSaveEdit(item.id)}
                        title="حفظ"
                        style={{ background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: '6px', padding: '7px 10px', cursor: 'pointer', display: 'inline-flex' }}
                      >
                        <Check size={14} />
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        title="إلغاء"
                        style={{ background: '#e5e7eb', color: '#374151', border: 'none', borderRadius: '6px', padding: '7px 10px', cursor: 'pointer', display: 'inline-flex' }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ width: '26px', height: '26px', borderRadius: '50%', backgroundColor: '#fef2f2', color: '#ef4444', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.78rem' }}>
                          {idx + 1}
                        </span>
                        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                          {item.reason}
                        </span>
                      </div>

                      {isAdmin && (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            onClick={() => {
                              setEditingId(item.id);
                              setEditingText(item.reason);
                            }}
                            title="تعديل السبب"
                            style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', padding: '4px' }}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => handleDelete(item)}
                            title="حذف السبب"
                            style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      )}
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
