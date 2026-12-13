import React, { useState, useEffect } from 'react';
import {
  X,
  Phone,
  MessageCircle,
  User,
  Send,
  Eye,
  Sparkles,
  CheckCircle,
  AlertTriangle,
  Pencil
} from 'lucide-react';
import {
  STATUS,
  STATUS_META,
  TYPE_LEAD_META,
  CANCELLATION_REASONS
} from '../types/crmConstants';
import { CRM_API } from '../services/api';
import { buildTimelineEvents } from '../utils/timeline';

export default function LeadDetailsModal({
  lead,
  projects,
  employees,
  onClose,
  onEditLead,
  onUpdateStatus,
  onAssignEmployee,
  onAddComment,
  onUpdateLead
}) {
  const [activeTab, setActiveTab] = useState('info'); // info | comments | timeline
  const [commentText, setCommentText] = useState('');
  const [selectedStatus, setSelectedStatus] = useState(lead.status);
  const [selectedReasonId, setSelectedReasonId] = useState(lead.cancellationReasonId || 1);
  const [customReason, setCustomReason] = useState(lead.cancellationReason || '');
  const [showCancelPrompt, setShowCancelPrompt] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(lead.employeeId || '');
  const [selectedProject, setSelectedProject] = useState(lead.projectId || '');
  const [leadBudget, setLeadBudget] = useState(lead.budget || '');
  const [historyItems, setHistoryItems] = useState([]);
  const [commentsList, setCommentsList] = useState(lead.comments || []);

  useEffect(() => {
    let active = true;
    if (!lead?.id) return;
    CRM_API.getLeadHistory(lead.id)
      .then((items) => {
        if (active) setHistoryItems(items || []);
      })
      .catch(() => {
        if (active) setHistoryItems([]);
      });
    CRM_API.getCommentsByLeadId(lead.id)
      .then((items) => {
        if (active) setCommentsList(items || []);
      })
      .catch(() => {
        if (active) setCommentsList(lead.comments || []);
      });
    return () => { active = false; };
  }, [lead?.id, lead?.status, lead?.employeeId, lead?.updated, lead?.assigned, lead?.comments?.length]);

  const statusMeta = STATUS_META[lead.status] || STATUS_META[STATUS.FreshLead];
  const typeMeta = TYPE_LEAD_META[lead.typeLead];

  const handleStatusChange = (newStatusVal) => {
    const val = Number(newStatusVal);
    if (val === STATUS.Cancellation) {
      setSelectedStatus(val);
      setShowCancelPrompt(true);
    } else {
      setSelectedStatus(val);
      setShowCancelPrompt(false);
      onUpdateStatus(lead.id, val);
    }
  };

  const handleConfirmCancellation = () => {
    const reasonObj = CANCELLATION_REASONS.find((r) => r.id === Number(selectedReasonId));
    const reasonText = reasonObj ? reasonObj.reason : customReason;
    onUpdateStatus(lead.id, STATUS.Cancellation, selectedReasonId, reasonText);
    setShowCancelPrompt(false);
  };

  const handleAssignChange = (empId) => {
    setSelectedEmployee(empId);
    onAssignEmployee(lead.id, empId);
  };

  const handleSaveAttributes = () => {
    onUpdateLead(lead.id, {
      projectId: selectedProject,
      budget: Number(leadBudget) || null,
    });
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    const text = commentText.trim();
    setCommentText('');
    await onAddComment(lead.id, text, 'خالد توفيق (المستخدم)');
    try {
      const latestComments = await CRM_API.getCommentsByLeadId(lead.id);
      setCommentsList(latestComments || []);
    } catch {
      // Fallback handled by parent refresh
    }
  };

  // Build Timeline Log from lead events & backend LeadHistory
  const timelineEvents = buildTimelineEvents(lead, historyItems);

  const tabs = [
    { id: 'info', label: 'البيانات', labelEn: '(Lead Info)' },
    { id: 'comments', label: 'التعليقات', labelEn: '(Comments)', count: commentsList.length },
    { id: 'timeline', label: 'سجل النشاط', labelEn: '(Timeline Log)', count: timelineEvents.length },
  ];

  return (
    <div
      className="lead-details-overlay"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        backdropFilter: 'blur(2px)',
        zIndex: 1000,
        display: 'flex',
        justifyContent: 'flex-end',
      }}
    >
      {/* Slide-Over Drawer (Desktop) / Bottom Sheet (Mobile) */}
      <div
        className="lead-details-drawer"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '720px',
          maxWidth: '96vw',
          height: '100dvh',
          backgroundColor: 'var(--bg-app)',
          boxShadow: '-10px 0 30px rgba(0, 0, 0, 0.15)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Top Drawer Header */}
        <div
          style={{
            padding: '16px 24px 16px',
            backgroundColor: 'var(--bg-surface)',
            borderBottom: '1px solid var(--border-color)',
            flexShrink: 0,
          }}
        >
          {/* Mobile Drag Handle */}
          <div className="mobile-only" style={{ textAlign: 'center', marginBottom: '10px' }}>
            <span
              style={{
                display: 'inline-block',
                width: '40px',
                height: '4px',
                borderRadius: '999px',
                backgroundColor: '#cbd5e1',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              معاينة العميل (Lead Preview)
            </h2>

            {/* Action Icon Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--primary)',
                  color: '#fff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Eye size={16} />
              </span>
              {onEditLead && (
                <button
                  type="button"
                  onClick={() => onEditLead(lead)}
                  title="تعديل"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Pencil size={15} />
                </button>
              )}
              <a
                href={`tel:${lead.phoneNumber}`}
                title="اتصال"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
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
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-surface)',
                  color: '#10b981',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MessageCircle size={15} />
              </a>
              <button
                onClick={onClose}
                title="إغلاق"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
            {lead.name}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', fontSize: '0.82rem' }}>
            <span style={{ direction: 'ltr', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
              {lead.phoneNumber}
            </span>
            <span
              style={{
                padding: '2px 10px',
                borderRadius: '999px',
                backgroundColor: '#f1f5f9',
                color: '#475569',
                fontWeight: 600,
                fontSize: '0.76rem',
              }}
            >
              {lead.projectName || 'بدون مشروع'}
            </span>
            <span
              style={{
                padding: '2px 10px',
                borderRadius: '999px',
                backgroundColor: statusMeta.bgColor,
                color: statusMeta.color,
                fontWeight: 700,
                fontSize: '0.75rem',
              }}
            >
              {statusMeta.labelEn}
            </span>
          </div>
        </div>

        {/* Tabs Navigation */}
        <div
          style={{
            padding: '10px 24px',
            backgroundColor: 'var(--bg-surface)',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            overflowX: 'auto',
            flexShrink: 0,
          }}
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '7px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: isActive ? 'var(--primary-light)' : 'transparent',
                  color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                  fontFamily: 'inherit',
                  fontSize: '0.82rem',
                  fontWeight: isActive ? 700 : 500,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  whiteSpace: 'nowrap',
                }}
              >
                <span>{tab.label} <span className="desktop-only">{tab.labelEn}</span></span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span
                    style={{
                      backgroundColor: isActive ? 'var(--primary)' : '#e5e7eb',
                      color: isActive ? '#fff' : '#374151',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      padding: '1px 7px',
                      borderRadius: '999px',
                    }}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', scrollbarGutter: 'stable', WebkitOverflowScrolling: 'touch', padding: '20px 24px 40px' }}>
          {activeTab === 'info' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* Lead Key-Value Read-Only Preview Card */}
              <div
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderRadius: '12px',
                  border: '1px solid var(--border-color)',
                  padding: '20px',
                }}
              >
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                    gap: '16px 28px',
                    fontSize: '0.84rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '10px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>اسم العميل</span>
                    <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{lead.name}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '10px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>رقم الهاتف</span>
                    <span style={{ fontWeight: 600, direction: 'ltr', color: 'var(--text-primary)' }}>{lead.phoneNumber}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '10px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>القناة</span>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{lead.channelName || 'غير محدد'}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '10px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>الحالة (Status)</span>
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: '999px',
                        backgroundColor: statusMeta.bgColor,
                        color: statusMeta.color,
                        fontWeight: 700,
                        fontSize: '0.78rem',
                      }}
                    >
                      {statusMeta.labelEn}
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '10px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>تاريخ الإنشاء</span>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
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

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '10px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>مسؤول المبيعات</span>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{lead.employeeName || 'غير معيّن'}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '10px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>المشروع</span>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{lead.projectName || 'غير محدد'}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '10px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>النوع / الميزانية</span>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {typeMeta?.labelEn || 'Sale'}
                      {lead.budget ? ` — ${Number(lead.budget).toLocaleString()} ج.م` : ''}
                    </span>
                  </div>
                </div>
              </div>

              {/* Projects Mini-Table */}
              <div
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderRadius: '12px',
                  border: '1px solid var(--border-color)',
                  overflow: 'hidden',
                }}
              >
                <div style={{ padding: '12px 18px', fontWeight: 700, fontSize: '0.9rem', borderBottom: '1px solid var(--border-color)' }}>
                  المشاريع (Projects)
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                      <th style={{ padding: '10px 14px' }}>#</th>
                      <th style={{ padding: '10px 14px' }}>المشروع</th>
                      <th style={{ padding: '10px 14px' }}>القناة</th>
                      <th style={{ padding: '10px 14px' }}>المبيعات</th>
                      <th style={{ padding: '10px 14px' }}>تاريخ الإنشاء</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ padding: '12px 14px' }}>1</td>
                      <td style={{ padding: '12px 14px', fontWeight: 600 }}>{lead.projectName || 'غير محدد'}</td>
                      <td style={{ padding: '12px 14px' }}>{lead.channelName || '—'}</td>
                      <td style={{ padding: '12px 14px' }}>{lead.employeeName || 'غير معيّن'}</td>
                      <td style={{ padding: '12px 14px', color: 'var(--text-muted)' }}>
                        {new Date(lead.created).toLocaleDateString('en-GB')}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'comments' && (
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: '12px',
                border: '1px solid var(--border-color)',
                padding: '18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              <form onSubmit={handleCommentSubmit} style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  placeholder="أضف تعليقاً أو ملاحظة متابعة..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  style={{
                    flex: 1,
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    fontFamily: 'inherit',
                    fontSize: '0.84rem',
                  }}
                />
                <button type="submit" className="btn btn-primary btn-sm" style={{ borderRadius: '8px', padding: '0 16px' }}>
                  <Send size={14} /> إرسال
                </button>
              </form>

              {commentsList.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                  لا توجد تعليقات حتى الآن.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {[...commentsList]
                    .sort((a, b) => new Date(b.createdAt || b.created || 0) - new Date(a.createdAt || a.created || 0))
                    .map((c, idx) => {
                      const commentDate = c.createdAt || c.created;
                      return (
                        <div
                          key={c.id || idx}
                          style={{
                            padding: '12px 14px',
                            borderRadius: '8px',
                            backgroundColor: '#f8fafc',
                            border: '1px solid var(--border-light)',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{c.author || 'المستخدم'}</span>
                            <span>
                              {commentDate
                                ? new Date(commentDate).toLocaleString('en-GB', {
                                    year: 'numeric',
                                    month: '2-digit',
                                    day: '2-digit',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    second: '2-digit',
                                    hour12: true,
                                  })
                                : ''}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{c.text}</div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'timeline' && (
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: '12px',
                border: '1px solid var(--border-color)',
              }}
            >
              <div style={{ padding: '14px 18px', fontWeight: 700, fontSize: '0.9rem', borderBottom: '1px solid var(--border-color)' }}>
                سجل الإجراءات (Actions Log)
              </div>

              <div style={{ padding: '12px 16px' }}>
                <div
                  className="desktop-only"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '40px 120px 115px 1fr',
                    padding: '8px 0',
                    borderBottom: '1px solid var(--border-color)',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: 'var(--text-secondary)',
                  }}
                >
                  <span />
                  <span>التاريخ</span>
                  <span>الوقت</span>
                  <span>الإجراء (Action)</span>
                </div>

                {timelineEvents.map((evt) => {
                  const d = new Date(evt.date);
                  const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
                  const timeStr = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
                  return (
                    <React.Fragment key={evt.id}>
                      {/* Desktop Timeline Row */}
                      <div
                        className="desktop-only"
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '40px 120px 115px 1fr',
                          alignItems: 'center',
                          padding: '14px 0',
                          borderBottom: '1px solid var(--border-light)',
                          fontSize: '0.82rem',
                        }}
                      >
                        <div
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '50%',
                            backgroundColor: '#f1f5f9',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#475569',
                          }}
                        >
                          <Sparkles size={13} />
                        </div>
                        <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{dateStr}</span>
                        <span style={{ color: 'var(--text-secondary)', direction: 'ltr', textAlign: 'right' }}>{timeStr}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '50%',
                              backgroundColor: '#64748b',
                              color: '#fff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            <User size={14} />
                          </div>
                          <div>
                            <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{evt.action}</div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>بواسطة: {evt.by}</div>
                          </div>
                        </div>
                      </div>

                      {/* Mobile Timeline Card Row */}
                      <div
                        className="mobile-only"
                        style={{
                          padding: '12px 0',
                          borderBottom: '1px solid var(--border-light)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                          <div
                            style={{
                              width: '30px',
                              height: '30px',
                              borderRadius: '50%',
                              backgroundColor: 'var(--primary-light)',
                              color: 'var(--primary)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              marginTop: '2px',
                            }}
                          >
                            <Sparkles size={14} />
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '0.84rem', lineHeight: 1.45 }}>
                              {evt.action}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                              بواسطة: {evt.by}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '6px', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                              <span>{dateStr}</span>
                              <span>•</span>
                              <span dir="ltr">{timeStr}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Mobile Bottom Quick Action Bar (Call / WhatsApp / Comment) */}
        <div
          className="mobile-only-flex"
          style={{
            padding: '10px 16px calc(12px + env(safe-area-inset-bottom))',
            backgroundColor: 'var(--bg-surface)',
            borderTop: '1px solid var(--border-color)',
            gap: '10px',
            flexShrink: 0,
          }}
        >
          <a
            href={`tel:${lead.phoneNumber}`}
            style={{
              flex: 1,
              height: '42px',
              borderRadius: '12px',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-app)',
              color: 'var(--text-primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Phone size={18} />
          </a>
          <a
            href={`https://wa.me/${(lead.phoneNumber || '').replace(/[^0-9]/g, '')}`}
            target="_blank"
            rel="noreferrer"
            style={{
              flex: 1,
              height: '42px',
              borderRadius: '12px',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-app)',
              color: '#10b981',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MessageCircle size={18} />
          </a>
          <button
            type="button"
            onClick={() => setActiveTab('comments')}
            style={{
              flex: 1,
              height: '42px',
              borderRadius: '12px',
              border: '1px solid var(--border-color)',
              backgroundColor: activeTab === 'comments' ? 'var(--primary-light)' : 'var(--bg-app)',
              color: activeTab === 'comments' ? 'var(--primary)' : 'var(--text-primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <Send size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
