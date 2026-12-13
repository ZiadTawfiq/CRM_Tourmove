import React, { useState } from 'react';
import { Share2, Plus, Pencil, Trash2, Check, X, Megaphone } from 'lucide-react';
import { ROLES } from '../types/crmConstants';

export default function ChannelsView({
  channels = [],
  leads = [],
  currentUser,
  onCreateChannel,
  onUpdateChannel,
  onDeleteChannel
}) {
  const isAdmin = currentUser && Number(currentUser.role) === ROLES.Admin;
  const [channelName, setChannelName] = useState('');
  const [isCampaign, setIsCampaign] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [editingIsCampaign, setEditingIsCampaign] = useState(false);
  const [error, setError] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!channelName.trim()) return;
    setError('');
    try {
      await onCreateChannel({ name: channelName.trim(), isCampaign });
      setChannelName('');
      setIsCampaign(false);
    } catch (err) {
      setError(err.message || 'تعذر إضافة القناة');
    }
  };

  const handleSaveEdit = async (id) => {
    if (!editingName.trim()) return;
    setError('');
    try {
      await onUpdateChannel(id, { name: editingName.trim(), isCampaign: editingIsCampaign });
      setEditingId(null);
      setEditingName('');
      setEditingIsCampaign(false);
    } catch (err) {
      setError(err.message || 'تعذر تعديل القناة');
    }
  };

  const handleDelete = async (ch) => {
    if (!window.confirm(`هل أنت متأكد من حذف القناة "${ch.name}"؟`)) return;
    setError('');
    try {
      await onDeleteChannel(ch.id);
    } catch (err) {
      setError(err.message || 'تعذر حذف القناة');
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
            <Share2 size={20} color="var(--primary)" />
            <span>إدارة قنوات الجلب (Channels)</span>
          </h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '4px 0 0' }}>
            قنوات التسويق ومصادر العملاء (Facebook Ads, Google Ads, WhatsApp, Referral...)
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
              alignItems: 'center',
              gap: '12px',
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
              placeholder="اسم القناة الجديدة (مثال: Facebook Ads) *"
              value={channelName}
              onChange={(e) => setChannelName(e.target.value)}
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

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 14px',
                borderRadius: '8px',
                border: `1px solid ${isCampaign ? 'var(--primary)' : 'var(--border-color)'}`,
                backgroundColor: isCampaign ? 'var(--primary-light)' : 'var(--bg-surface)',
                color: isCampaign ? 'var(--primary)' : 'var(--text-primary)',
                fontSize: '0.84rem',
                fontWeight: 700,
                cursor: 'pointer',
                userSelect: 'none',
              }}
            >
              <input
                type="checkbox"
                checked={isCampaign}
                onChange={(e) => setIsCampaign(e.target.checked)}
                style={{ width: '16px', height: '16px', accentColor: 'var(--primary)', cursor: 'pointer' }}
              />
              <Megaphone size={15} />
              <span>قناة كامبين (Campaign)</span>
            </label>

            <button type="submit" className="btn btn-primary" style={{ borderRadius: '8px', padding: '9px 18px' }}>
              <Plus size={16} />
              <span>إضافة قناة</span>
            </button>
          </form>
        )}

        {channels.length === 0 ? (
          <div style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)', backgroundColor: 'var(--bg-app)', borderRadius: '8px', fontSize: '0.86rem' }}>
            لا توجد قنوات مضافة بعد.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
            {channels.map((ch) => {
              const chLeadsCount = leads.filter((l) => l.channelId === ch.id).length;
              const isEditing = editingId === ch.id;

              return (
                <div
                  key={ch.id}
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
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        style={{
                          padding: '7px 10px',
                          borderRadius: '6px',
                          border: '1px solid var(--primary)',
                          fontFamily: 'inherit',
                          fontSize: '0.85rem',
                        }}
                      />
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={editingIsCampaign}
                          onChange={(e) => setEditingIsCampaign(e.target.checked)}
                          style={{ width: '15px', height: '15px', accentColor: 'var(--primary)' }}
                        />
                        <span>قناة كامبين (Campaign)</span>
                      </label>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button onClick={() => handleSaveEdit(ch.id)} className="btn btn-primary btn-sm" style={{ flex: 1, justifyContent: 'center' }}>
                          <Check size={14} /> حفظ
                        </button>
                        <button onClick={() => setEditingId(null)} className="btn btn-secondary btn-sm" style={{ flex: 1, justifyContent: 'center' }}>
                          <X size={14} /> إلغاء
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '8px',
                              backgroundColor: ch.isCampaign ? '#eef2ff' : 'var(--primary-light)',
                              color: 'var(--primary)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {ch.isCampaign ? <Megaphone size={17} /> : <Share2 size={17} />}
                          </div>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                              {ch.name}
                            </div>
                            {ch.isCampaign && (
                              <span style={{ display: 'inline-block', marginTop: '2px', fontSize: '0.7rem', fontWeight: 700, color: '#4154f1', backgroundColor: '#eef2ff', padding: '1px 7px', borderRadius: '999px' }}>
                                Campaign
                              </span>
                            )}
                          </div>
                        </div>

                        {isAdmin && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <button
                              onClick={() => {
                                setEditingId(ch.id);
                                setEditingName(ch.name);
                                setEditingIsCampaign(Boolean(ch.isCampaign));
                              }}
                              title="تعديل القناة"
                              style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', padding: '4px' }}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              onClick={() => handleDelete(ch)}
                              title="حذف القناة"
                              style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '8px', borderTop: '1px solid var(--border-light)', fontSize: '0.78rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>العملاء من هذه القناة:</span>
                    <span style={{ fontWeight: 800, color: 'var(--primary)', backgroundColor: 'var(--primary-light)', padding: '2px 9px', borderRadius: '999px' }}>
                      {chLeadsCount} عميل
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
