import React, { useState } from 'react';
import { UserPlus, User, Mail, Lock, Shield, CheckCircle, AlertCircle, ShieldAlert, Eye, EyeOff } from 'lucide-react';
import { CRM_API } from '../services/api';
import { ROLES, ROLE_LABELS } from '../types/crmConstants';

export default function SignupView({ currentUser, onUserCreated }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState(ROLES.SalesRep);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const isAdmin = currentUser && Number(currentUser.role) === ROLES.Admin;

  if (!isAdmin) {
    return (
      <div
        style={{
          maxWidth: '480px',
          margin: '40px auto',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: '12px',
          border: '1px solid #fecaca',
          padding: '28px',
          textAlign: 'center',
        }}
      >
        <ShieldAlert size={38} color="#ef4444" style={{ marginBottom: '10px' }} />
        <h3 style={{ margin: '0 0 8px', color: 'var(--text-primary)' }}>غير مصرح بالوصول</h3>
        <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
          صفحة إنشاء الحسابات (Sign Up) متاحة لمدير النظام (Admin) فقط.
        </p>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    try {
      const created = await CRM_API.registerEmployee({
        fullName,
        email,
        password,
        role: Number(role),
      });
      setSuccessMsg(`تم إنشاء حساب "${created.name}" (${created.email}) بنجاح.`);
      setFullName('');
      setEmail('');
      setPassword('');
      setRole(ROLES.SalesRep);
      if (onUserCreated) await onUserCreated();
    } catch (err) {
      setError(err.message || 'تعذر إنشاء الحساب');
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '20px 0' }}>
      <div
        style={{
          width: '100%',
          maxWidth: '580px',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: '18px',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-lg)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            backgroundColor: 'var(--bg-sidebar)',
            padding: '20px 24px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '8px',
              backgroundColor: 'var(--primary)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <UserPlus size={19} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#fff' }}>
              إنشاء حساب موظف جديد (Sign Up)
            </h2>
            <span style={{ fontSize: '0.75rem', color: 'var(--sidebar-text)' }}>
              متاح لمدير النظام (Admin) فقط
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {error && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#dc2626',
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                backgroundColor: '#ecfdf5',
                border: '1px solid #a7f3d0',
                color: '#059669',
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <CheckCircle size={16} />
              <span>{successMsg}</span>
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
              الاسم الكامل (FullName)
            </label>
            <div style={{ position: 'relative' }}>
              <User size={15} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                required
                placeholder="مثال: محمد علي"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 36px 9px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  fontFamily: 'inherit',
                  fontSize: '0.85rem',
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
              البريد الإلكتروني (Email)
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={15} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="email"
                required
                placeholder="employee@tourmove.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 36px 9px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  fontFamily: 'inherit',
                  fontSize: '0.85rem',
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
              كلمة المرور (Password)
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={15} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                placeholder="8 أحرف على الأقل (كبيرة، صغيرة، رقم، رمز)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 36px 9px 36px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  fontFamily: 'inherit',
                  fontSize: '0.85rem',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                style={{
                  position: 'absolute',
                  left: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  padding: '2px',
                }}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {/* Live Password Strength Checklist */}
            <div style={{ marginTop: '8px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 10px', fontSize: '0.73rem' }}>
              {[
                { ok: password.length >= 8, label: '8 أحرف على الأقل' },
                { ok: /[A-Z]/.test(password), label: 'حرف كبير (A-Z)' },
                { ok: /[a-z]/.test(password), label: 'حرف صغير (a-z)' },
                { ok: /\d/.test(password), label: 'رقم (0-9)' },
                { ok: /[^A-Za-z0-9]/.test(password), label: 'رمز خاص (@#$!...)' },
              ].map((rule, idx) => (
                <span key={idx} style={{ color: rule.ok ? '#10b981' : 'var(--text-muted)', fontWeight: rule.ok ? 700 : 500 }}>
                  {rule.ok ? '✓ ' : '○ '}
                  {rule.label}
                </span>
              ))}
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
              الصلاحية / الدور (Role)
            </label>
            <div style={{ position: 'relative' }}>
              <Shield size={15} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <select
                value={role}
                onChange={(e) => setRole(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '9px 36px 9px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontFamily: 'inherit',
                  fontSize: '0.85rem',
                }}
              >
                {Object.entries(ROLE_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{
              width: '100%',
              padding: '10px',
              borderRadius: '8px',
              fontWeight: 700,
              justifyContent: 'center',
              marginTop: '4px',
            }}
          >
            <UserPlus size={17} />
            <span>إنشاء الحساب</span>
          </button>
        </form>
      </div>
    </div>
  );
}
