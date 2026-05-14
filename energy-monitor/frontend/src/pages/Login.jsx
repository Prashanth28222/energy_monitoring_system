import React, { useState } from 'react';
import { login, register } from '../utils/api';

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    if (!form.email || !form.password) { setError('Email and password required'); return; }
    if (mode === 'register' && !form.name) { setError('Name required'); return; }
    setLoading(true);
    try {
      const res = mode === 'login' ? await login(form) : await register(form);
      const { token, user } = res.data;
      localStorage.setItem('ew_token', token);
      localStorage.setItem('ew_user', JSON.stringify(user));
      onLogin(user);
    } catch (e) {
      setError(e.response?.data?.message || 'Authentication failed');
    } finally { setLoading(false); }
  };

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg-base)',
      display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <div style={{ width: 400 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{
            width: 56, height: 56, background: 'var(--accent)', borderRadius: 16,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 28, margin: '0 auto 14px'
          }}>⚡</div>
          <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: -0.5 }}>EnergyWatch</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>Cloud Energy Monitoring System</p>
        </div>

        <div className="card" style={{ padding: 32 }}>
          {/* Tabs */}
          <div style={{ display: 'flex', background: 'var(--bg-base)', borderRadius: 8, padding: 4, marginBottom: 24 }}>
            {['login', 'register'].map(m => (
              <button key={m} onClick={() => { setMode(m); setError(''); }}
                style={{
                  flex: 1, padding: '8px 0', border: 'none', borderRadius: 6,
                  background: mode === m ? 'var(--bg-elevated)' : 'transparent',
                  color: mode === m ? 'var(--text-primary)' : 'var(--text-muted)',
                  fontFamily: 'var(--font)', fontSize: 13, fontWeight: 500, cursor: 'pointer',
                  transition: 'all 0.15s'
                }}>
                {m === 'login' ? '🔑 Sign In' : '📝 Register'}
              </button>
            ))}
          </div>

          {mode === 'register' && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="John Doe" />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input className="form-input" type="email" value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              placeholder={mode === 'login' ? 'admin@energywatch.com' : 'you@example.com'} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Password</label>
            <input className="form-input" type="password" value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              onKeyDown={e => e.key === 'Enter' && handleSubmit()}
              placeholder="••••••••" />
          </div>

          {error && (
            <div style={{ marginTop: 14, padding: '10px 14px', background: 'var(--danger-dim)', border: '1px solid rgba(255,77,109,0.3)', borderRadius: 8, fontSize: 13, color: 'var(--danger)' }}>
              ⚠️ {error}
            </div>
          )}

          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}
            style={{ width: '100%', justifyContent: 'center', marginTop: 20, padding: '12px' }}>
            {loading ? '⏳ Please wait…' : mode === 'login' ? '🔑 Sign In' : '📝 Create Account'}
          </button>

          {mode === 'login' && (
            <div style={{ marginTop: 16, padding: '12px 14px', background: 'var(--bg-base)', borderRadius: 8, fontSize: 12, color: 'var(--text-muted)' }}>
              Demo credentials: <span style={{ color: 'var(--accent)', fontFamily: 'var(--mono)' }}>admin@energywatch.com</span> / <span style={{ fontFamily: 'var(--mono)', color: 'var(--accent)' }}>admin123</span>
              <br /><span style={{ fontSize: 11 }}>(Click "🌱 Load Demo Data" after login to seed)</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
