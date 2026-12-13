import React from 'react';
import {
  LayoutDashboard,
  Users,
  BarChart3,
  Building2,
  UserCheck,
  UserPlus,
  KeyRound,
  LogOut,
  Settings,
  Smartphone,
  Layers,
  Share2,
  UserSquare2,
  XCircle
} from 'lucide-react';
import { ROLES } from '../types/crmConstants';

export default function Sidebar({ currentView, setCurrentView, duplicateCount, currentUser, onLogout, mobileOpen, onCloseMobile }) {
  const role = Number(currentUser?.role);
  const isAdmin = role === ROLES.Admin;
  const isTeamLeader = role === ROLES.TeamLeader;
  const isSalesRep = role === ROLES.SalesRep;
  const isMarketer = role === ROLES.Marketer;

  const mainItems = [
    { id: 'dashboard', label: 'Dashboard', labelAr: 'لوحة المؤشرات', icon: LayoutDashboard },
    {
      id: 'leads',
      label: 'Leads',
      labelAr: 'العملاء',
      icon: Users,
      badge: duplicateCount > 0 ? duplicateCount : null,
    },
    ...(isAdmin
      ? [{ id: 'projects', label: 'Projects & Groups', labelAr: 'المشاريع والمجموعات', icon: Building2 }]
      : []),
    ...(isAdmin || isMarketer
      ? [{ id: 'channels', label: 'Channels', labelAr: 'القنوات (Channels)', icon: Share2 }]
      : []),
    ...(isAdmin
      ? [
          { id: 'owners', label: 'Owners', labelAr: 'الملاك (Owners)', icon: UserSquare2 },
          { id: 'cancellationReasons', label: 'Cancellation Reasons', labelAr: 'أسباب الإلغاء', icon: XCircle },
        ]
      : []),
    ...(isAdmin || isTeamLeader || isMarketer
      ? [{ id: 'analytics', label: 'Reports', labelAr: 'التقارير', icon: BarChart3 }]
      : []),
    ...(isAdmin || isTeamLeader
      ? [{ id: 'team', label: 'Users', labelAr: 'فريق العمل', icon: UserCheck }]
      : []),
    ...(isAdmin
      ? [{ id: 'signup', label: 'Sign Up', labelAr: 'إنشاء حساب موظف', icon: UserPlus }]
      : []),
  ];

  const bottomItems = [
    { id: 'resetPassword', label: 'Reset Password', labelAr: 'تغيير كلمة المرور', icon: KeyRound },
    ...(isAdmin ? [{ id: 'settings', label: 'Settings', labelAr: 'الإعدادات', icon: Settings }] : []),
  ];

  const renderItem = (item) => {
    const Icon = item.icon;
    const isActive = currentView === item.id;
    return (
      <button
        key={item.id}
        id={`nav-${item.id}`}
        onClick={() => {
          setCurrentView(item.id);
          onCloseMobile?.();
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          padding: '10px 12px',
          borderRadius: '8px',
          border: 'none',
          background: isActive ? 'var(--sidebar-active, #2b3648)' : 'transparent',
          color: isActive ? '#ffffff' : 'var(--sidebar-text)',
          cursor: 'pointer',
          fontFamily: 'inherit',
          fontSize: '0.88rem',
          fontWeight: isActive ? 700 : 500,
          textAlign: 'right',
          transition: 'var(--transition)',
        }}
        onMouseEnter={(e) => {
          if (!isActive) e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.06)';
        }}
        onMouseLeave={(e) => {
          if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Icon size={18} style={{ color: isActive ? '#ffffff' : '#94a3b8' }} />
          <span>{item.labelAr}</span>
        </div>
        {item.badge && (
          <span
            style={{
              backgroundColor: '#ef4444',
              color: '#fff',
              fontSize: '0.68rem',
              padding: '1px 7px',
              borderRadius: '999px',
              fontWeight: 700,
            }}
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <aside
      className={`crm-sidebar ${mobileOpen ? 'open' : ''}`}
      style={{
        width: '235px',
        backgroundColor: 'var(--bg-sidebar)',
        color: 'var(--sidebar-text)',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        borderLeft: '1px solid rgba(255,255,255,0.06)',
        transition: 'var(--transition)',
      }}
    >
      {/* Brand Header */}
      <div
        style={{
          padding: '18px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        }}
      >
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            padding: '4px 8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <img
            src="/tourmove-logo.png"
            alt="Tour Move"
            style={{ height: '28px', width: 'auto', objectFit: 'contain', display: 'block' }}
          />
        </div>
        <div>
          <h2 style={{ fontSize: '1.02rem', fontWeight: 800, color: '#fff', letterSpacing: '0.2px', margin: 0 }}>
            Tourmove <span style={{ color: '#60a5fa', fontWeight: 600, fontSize: '0.75rem' }}>CRM</span>
          </h2>
        </div>
      </div>

      {/* Main Navigation */}
      <nav style={{ flex: 1, padding: '14px 10px', display: 'flex', flexDirection: 'column', gap: '4px', overflowY: 'auto' }}>
        {mainItems.map(renderItem)}
      </nav>

      {/* Bottom Settings */}
      <div
        style={{
          padding: '12px 10px 18px',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
        }}
      >
        {bottomItems.map(renderItem)}
        {onLogout && (
          <button
            onClick={onLogout}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              width: '100%',
              padding: '10px 12px',
              borderRadius: '8px',
              border: 'none',
              background: 'transparent',
              color: '#fca5a5',
              cursor: 'pointer',
              fontFamily: 'inherit',
              fontSize: '0.88rem',
              fontWeight: 600,
              textAlign: 'right',
            }}
          >
            <LogOut size={18} />
            <span>تسجيل الخروج</span>
          </button>
        )}
      </div>
    </aside>
  );
}
