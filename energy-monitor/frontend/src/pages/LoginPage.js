// src/pages/LoginPage.js
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await login(form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally { setLoading(false); }
  };

  const fillDemo = (type) => {
    const creds = {
      household: { email: 'rahul@example.com', password: 'Test@123' },
      industry: { email: 'manager@acmefactory.com', password: 'Industry@123' },
      admin: { email: 'admin@energymonitor.com', password: 'Admin@123' }
    };
    setForm(creds[type]);
  };

  return (
    <div className="auth-page">
      <div className="auth-bg-effect" />
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-icon">⚡</div>
          <h1 className="auth-title">Welcome Back</h1>
          <p className="auth-subtitle">Sign in to your Energy Monitor account</p>
        </div>

        {error && <div className="alert alert-error">⚠️ {error}</div>}

        <form onSubmit={submit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input name="email" type="email" className="form-input" placeholder="you@example.com" value={form.email} onChange={handle} required />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input name="password" type="password" className="form-input" placeholder="••••••••" value={form.password} onChange={handle} required />
          </div>
          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', justifyContent: 'center', marginTop: 4 }} disabled={loading}>
            {loading ? '⏳ Signing in...' : '→ Sign In'}
          </button>
        </form>

        <div className="divider" />

        <div style={{ marginBottom: 16 }}>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10, textAlign: 'center', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Quick Demo Access</p>
          <div style={{ display: 'flex', gap: 8 }}>
            {['household', 'industry', 'admin'].map(t => (
              <button key={t} onClick={() => fillDemo(t)} className="btn btn-outline btn-sm" style={{ flex: 1, justifyContent: 'center', fontSize: 11, textTransform: 'capitalize' }}>
                {t === 'household' ? '🏠' : t === 'industry' ? '🏭' : '👑'} {t}
              </button>
            ))}
          </div>
        </div>

        <p style={{ textAlign: 'center', fontSize: 14, color: 'var(--text-muted)' }}>
          No account? <Link to="/register" style={{ color: 'var(--h-primary)', fontWeight: 600, textDecoration: 'none' }}>Create one →</Link>
        </p>
      </div>
    </div>
  );
}
