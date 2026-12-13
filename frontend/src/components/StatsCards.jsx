import React from 'react';
import {
  Users,
  UserPlus,
  Clock,
  CalendarCheck,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Bell,
  Sun,
  Moon
} from 'lucide-react';
import { STATUS } from '../types/crmConstants';

export default function StatsCards({ leads, onSelectStage, currentUser, duplicateCount = 0, theme, toggleTheme }) {
  const totalLeads = leads.length;
  const duplicatedLeads = leads.filter(l => l.isDuplicated).length;
  const freshLeads = leads.filter(l => l.status === STATUS.FreshLead).length;
  const followUpLeads = leads.filter(l => l.status === STATUS.FollowUp).length;
  const orientationLeads = leads.filter(l => l.status === STATUS.Orientation).length;
  const reservationLeads = leads.filter(l => l.status === STATUS.Reservation).length;
  const cancelledLeads = leads.filter(l => l.status === STATUS.Cancellation).length;

  const wonBudget = leads
    .filter(l => l.status === STATUS.Reservation)
    .reduce((acc, curr) => acc + (curr.budget || 0), 0);

  const conversionRate = totalLeads > 0 ? ((reservationLeads / totalLeads) * 100).toFixed(1) : 0;

  const formatCurrency = (val) => {
    if (val >= 1000000) {
      return `${(val / 1000000).toFixed(1)} مليون ج.م`;
    }
    return `${val.toLocaleString()} ج.م`;
  };

  const cards = [
    {
      id: 'stat-total',
      tab: 'ALL',
      title: 'إجمالي العملاء',
      value: totalLeads,
      subValue: `${conversionRate}% معدل التحويل`,
      icon: Users,
      color: '#4154f1',
      bgGrad: 'rgba(65, 84, 241, 0.12)',
    },
    {
      id: 'stat-fresh',
      tab: 'FRESH',
      title: 'عملاء جدد (Fresh)',
      value: freshLeads,
      subValue: 'بانتظار التواصل الأول',
      icon: UserPlus,
      color: '#10b981',
      bgGrad: 'rgba(16, 185, 129, 0.12)',
    },
    {
      id: 'stat-followup',
      tab: 'FOLLOWUP',
      title: 'متابعة (Follow-Up)',
      value: followUpLeads,
      subValue: 'مفاوضات وتواصل جاري',
      icon: Clock,
      color: '#f59e0b',
      bgGrad: 'rgba(245, 158, 11, 0.12)',
    },
    {
      id: 'stat-orientation',
      tab: 'ORIENTATION',
      title: 'معاينة / مقابلة (Orientation)',
      value: orientationLeads,
      subValue: 'مواعيد زيارة ومقابلات',
      icon: CalendarCheck,
      color: '#6366f1',
      bgGrad: 'rgba(99, 102, 241, 0.12)',
    },
    {
      id: 'stat-reservation',
      tab: 'RESERVED',
      title: 'حجوزات مؤكدة (Reservation)',
      value: reservationLeads,
      subValue: formatCurrency(wonBudget),
      icon: CheckCircle2,
      color: '#ea580c',
      bgGrad: 'rgba(234, 88, 12, 0.12)',
    },
    {
      id: 'stat-cancellation',
      tab: 'CANCELLED',
      title: 'ملغي (Cancellation)',
      value: cancelledLeads,
      subValue: 'طلبات ملغاة',
      icon: XCircle,
      color: '#ef4444',
      bgGrad: 'rgba(239, 68, 68, 0.12)',
    },
  ];

  const mobileCards = [
    { id: 'm-all', tab: 'ALL', label: 'All Leads', labelAr: 'إجمالي العملاء', value: totalLeads, pct: totalLeads > 0 ? 100 : 0, color: '#3b49df' },
    { id: 'm-dup', tab: 'DUPLICATED', label: 'Duplicate Leads', labelAr: 'العملاء المكررون', value: duplicatedLeads, pct: totalLeads > 0 ? Math.round((duplicatedLeads / totalLeads) * 100) : 0, color: '#3b49df' },
    { id: 'm-fresh', tab: 'FRESH', label: 'Fresh Leads', labelAr: 'عملاء جدد', value: freshLeads, pct: totalLeads > 0 ? Math.round((freshLeads / totalLeads) * 100) : 0, color: '#3b49df' },
    { id: 'm-follow', tab: 'FOLLOWUP', label: 'Follow-Up', labelAr: 'متابعة', value: followUpLeads, pct: totalLeads > 0 ? Math.round((followUpLeads / totalLeads) * 100) : 0, color: '#3b49df' },
    { id: 'm-orient', tab: 'ORIENTATION', label: 'Orientation', labelAr: 'معاينة', value: orientationLeads, pct: totalLeads > 0 ? Math.round((orientationLeads / totalLeads) * 100) : 0, color: '#3b49df' },
    { id: 'm-res', tab: 'RESERVED', label: 'Reservation', labelAr: 'حجز مؤكد', value: reservationLeads, pct: totalLeads > 0 ? Math.round((reservationLeads / totalLeads) * 100) : 0, color: '#3b49df' },
    { id: 'm-cancel', tab: 'CANCELLED', label: 'Cancellation', labelAr: 'ملغي', value: cancelledLeads, pct: totalLeads > 0 ? Math.round((cancelledLeads / totalLeads) * 100) : 0, color: '#3b49df' },
  ];

  return (
    <>
      {/* ==================== MOBILE HOME DASHBOARD (<= 768px) ==================== */}
      <div className="mobile-only">
        {/* Navy App Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #1b2569 0%, #24338f 100%)',
            color: '#ffffff',
            padding: 'calc(12px + env(safe-area-inset-top)) 16px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 4px 16px rgba(27, 37, 105, 0.22)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '10px',
                padding: '4px 8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.12)',
              }}
            >
              <img
                src="/tourmove-logo.png"
                alt="Tourmove"
                style={{ height: '24px', width: 'auto', objectFit: 'contain', display: 'block' }}
              />
            </div>
            <div style={{ lineHeight: 1.15 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '1.05rem', fontWeight: 800, letterSpacing: '0.2px' }}>
                  Tourmove
                </span>
                <span
                  style={{
                    fontSize: '0.6rem',
                    fontWeight: 800,
                    padding: '2px 6px',
                    borderRadius: '6px',
                    background: 'rgba(96, 165, 250, 0.25)',
                    color: '#bfdbfe',
                  }}
                >
                  CRM
                </span>
              </div>
              {currentUser?.fullName && (
                <div style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.75)', fontWeight: 500, marginTop: '1px' }}>
                  {currentUser.fullName}
                </div>
              )}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'rgba(255, 255, 255, 0.12)',
              padding: '4px 6px',
              borderRadius: '999px',
            }}
          >
            <button
              type="button"
              onClick={() => onSelectStage('DUPLICATED')}
              style={{
                position: 'relative',
                background: 'transparent',
                border: 'none',
                color: '#fff',
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <Bell size={17} />
              {(duplicateCount || duplicatedLeads) > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: '-2px',
                    left: '-2px',
                    backgroundColor: '#ef4444',
                    color: '#fff',
                    fontSize: '0.6rem',
                    fontWeight: 800,
                    minWidth: '17px',
                    height: '17px',
                    padding: '0 4px',
                    borderRadius: '999px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '2px solid #1e2b7a',
                  }}
                >
                  {duplicateCount || duplicatedLeads}
                </span>
              )}
            </button>

            {toggleTheme && (
              <button
                type="button"
                onClick={toggleTheme}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#fff',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                {theme === 'dark' ? <Sun size={16} color="#fbbf24" /> : <Moon size={16} />}
              </button>
            )}

            <div
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.22)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '0.8rem',
                color: '#fff',
              }}
            >
              {(currentUser?.fullName || 'م').charAt(0)}
            </div>
          </div>
        </div>

        {/* Dashboard Section */}
        <div style={{ padding: '16px 14px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              لوحة المؤشرات
            </h2>
            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              Dashboard
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {mobileCards.map((c) => (
              <div
                key={c.id}
                onClick={() => onSelectStage(c.tab)}
                style={{
                  background: 'var(--bg-surface)',
                  borderRadius: '14px',
                  padding: '14px',
                  border: '1px solid var(--border-color)',
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {c.labelAr}
                  </div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                    {c.label}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
                    {c.value.toLocaleString()}
                  </div>
                  <div style={{ height: '4px', width: '100%', backgroundColor: 'var(--bg-app)', borderRadius: '999px', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${c.value > 0 ? Math.max(c.pct, 4) : 0}%`,
                        backgroundColor: c.color,
                        borderRadius: '999px',
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ==================== DESKTOP STATS CARDS (> 768px) ==================== */}
      <div
        className="desktop-only"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '16px',
          marginBottom: '28px'
        }}
      >
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div
            key={c.id}
            id={c.id}
            className="glass-card"
            onClick={() => onSelectStage && onSelectStage(c.tab)}
            style={{
              padding: '20px',
              background: 'var(--bg-surface)',
              position: 'relative',
              overflow: 'hidden',
              cursor: onSelectStage ? 'pointer' : 'default',
              transition: 'var(--transition)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                {c.title}
              </span>
              <div
                title={`الانتقال إلى ${c.title}`}
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: c.bgGrad,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: c.color,
                  cursor: 'pointer',
                }}
              >
                <Icon size={20} />
              </div>
            </div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '4px' }}>
              {c.value}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '4px' }}>
              <TrendingUp size={13} style={{ color: c.color }} />
              <span>{c.subValue}</span>
            </div>
          </div>
        );
      })}
      </div>
    </>
  );
}
