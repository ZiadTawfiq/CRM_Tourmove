import React from 'react';
import { 
  Search, 
  Plus, 
  Sun, 
  Moon, 
  Bell, 
  LogOut,
  Menu
} from 'lucide-react';
import { ROLE_LABELS } from '../types/crmConstants';

export default function Navbar({ 
  searchQuery, 
  setSearchQuery, 
  onOpenCreateModal, 
  theme, 
  toggleTheme,
  duplicateCount,
  currentUser,
  onLogout,
  onOpenMobileMenu,
  hideOnMobileLeads = false
}) {
  return (
    <header className={`crm-navbar ${hideOnMobileLeads ? 'mobile-hide-leads-nav' : ''}`} style={{
      height: '60px',
      backgroundColor: 'var(--bg-surface)',
      borderBottom: '1px solid var(--border-color)',
      padding: '0 28px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'sticky',
      top: 0,
      zIndex: 50,
    }}>
      {/* Mobile Menu Button */}
      {onOpenMobileMenu && (
        <button
          type="button"
          className="mobile-menu-btn btn-icon"
          onClick={onOpenMobileMenu}
          title="القائمة"
          style={{ width: '38px', height: '38px', borderRadius: '10px' }}
        >
          <Menu size={20} />
        </button>
      )}

      {/* Search Input */}
      <div className="crm-navbar-search" style={{ position: 'relative', width: '340px', maxWidth: '100%' }}>
        <Search 
          size={16} 
          style={{ 
            position: 'absolute', 
            right: '12px', 
            top: '50%', 
            transform: 'translateY(-50%)', 
            color: 'var(--text-muted)' 
          }} 
        />
        <input
          id="global-search-input"
          type="text"
          placeholder="بحث برقم الهاتف أو اسم العميل..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: '100%',
            padding: '7px 36px 7px 12px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            fontFamily: 'inherit',
            fontSize: '0.84rem',
            outline: 'none',
            transition: 'var(--transition)'
          }}
          onFocus={(e) => {
            e.target.style.borderColor = 'var(--primary)';
            e.target.style.boxShadow = '0 0 0 3px var(--primary-light)';
          }}
          onBlur={(e) => {
            e.target.style.borderColor = 'var(--border-color)';
            e.target.style.boxShadow = 'none';
          }}
        />
      </div>

      {/* Right Controls */}
      <div className="crm-navbar-actions" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        {/* Create Lead Button */}
        <button
          id="btn-add-new-lead"
          className="btn btn-primary"
          onClick={onOpenCreateModal}
          style={{ padding: '9px 18px', borderRadius: 'var(--radius-full)' }}
        >
          <Plus size={18} />
          <span className="crm-add-btn-text">إضافة عميل جديد</span>
        </button>

        {/* Theme Switcher */}
        <button
          id="btn-toggle-theme"
          className="btn-icon"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
          style={{ borderRadius: '50%', width: '38px', height: '38px' }}
        >
          {theme === 'dark' ? <Sun size={18} color="#f59e0b" /> : <Moon size={18} />}
        </button>

        {/* Notification Bell with Badge */}
        <div style={{ position: 'relative' }}>
          <button
            id="btn-notifications"
            className="btn-icon"
            style={{ borderRadius: '50%', width: '38px', height: '38px' }}
            title="الإشعارات"
          >
            <Bell size={18} />
          </button>
          {duplicateCount > 0 && (
            <span style={{
              position: 'absolute',
              top: '-4px',
              left: '-4px',
              backgroundColor: '#ef4444',
              color: '#fff',
              fontSize: '0.65rem',
              fontWeight: 800,
              width: '18px',
              height: '18px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid var(--bg-surface)'
            }}>
              {duplicateCount}
            </span>
          )}
        </div>

        {/* Divider */}
        <div style={{ height: '24px', width: '1px', backgroundColor: 'var(--border-color)' }}></div>

        {/* Current User Pill */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '4px 10px 4px 6px',
          borderRadius: 'var(--radius-full)',
          backgroundColor: 'var(--bg-app)',
          border: '1px solid var(--border-color)'
        }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            background: 'var(--accent-gradient)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontWeight: 700,
            fontSize: '0.85rem'
          }}>
            {(currentUser?.fullName || 'م').charAt(0)}
          </div>
          <div className="crm-user-meta" style={{ textAlign: 'right', lineHeight: 1.2 }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {currentUser?.fullName || 'مستخدم النظام'}
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--primary)', fontWeight: 600 }}>
              {ROLE_LABELS[currentUser?.role] || 'عضو فريق'}
            </div>
          </div>
          {onLogout && (
            <button
              onClick={onLogout}
              title="تسجيل الخروج"
              style={{
                background: 'none',
                border: 'none',
                color: '#ef4444',
                cursor: 'pointer',
                display: 'inline-flex',
                padding: '4px',
              }}
            >
              <LogOut size={16} />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
