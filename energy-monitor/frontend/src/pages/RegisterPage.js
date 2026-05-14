// src/pages/RegisterPage.js
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '', role: 'household', companyName: '', industry: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  const setRole = r => setForm(f => ({ ...f, role: r }));

  const submit = async e => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally { setLoading(false); }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg-effect" />
      <div className="auth-card" style={{ maxWidth: 500 }}>
        <div className="auth-logo">
          <div className="auth-logo-icon">⚡</div>
          <h1 className="auth-title">Create Account</h1>
          <p className="auth-subtitle">Join the Energy Monitor platform</p>
        </div>

        {error && <div className="alert alert-error">⚠️ {error}</div>}

        <div style={{ marginBottom: 20 }}>
          <label className="form-label">I am a...</label>
          <div className="role-selector">
            {[
              { key: 'household', icon: '🏠', label: 'Household User', sub: 'Track home energy' },
              { key: 'industry', icon: '🏭', label: 'Industry User', sub: 'Monitor factories' }
            ].map(r => (
              <div key={r.key} className={`role-option ${form.role === r.key ? 'selected' : ''}`} onClick={() => setRole(r.key)}>
                <div className="role-option-icon">{r.icon}</div>
                <div className="role-option-label">{r.label}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{r.sub}</div>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={submit}>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Username</label>
              <input name="username" className="form-input" placeholder="johndoe" value={form.username} onChange={handle} required minLength={3} />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input name="email" type="email" className="form-input" placeholder="you@example.com" value={form.email} onChange={handle} required />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input name="password" type="password" className="form-input" placeholder="Minimum 6 characters" value={form.password} onChange={handle} required minLength={6} />
          </div>

          {form.role === 'industry' && (
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Company Name</label>
                <input name="companyName" className="form-input" placeholder="ACME Corp" value={form.companyName} onChange={handle} />
              </div>
              <div className="form-group">
                <label className="form-label">Industry Type</label>
                <select name="industry" className="form-select" value={form.industry} onChange={handle}>
                  <option value="">Select industry</option>
                  {['Manufacturing','Automotive','Chemical','Food & Beverage','Textile','IT/Software','Pharmaceutical','Steel & Metals','Other'].map(i => (
                    <option key={i} value={i}>{i}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', justifyContent: 'center', marginTop: 4 }} disabled={loading}>
            {loading ? '⏳ Creating account...' : '✓ Create Account'}
          </button>
        </form>

        <div className="divider" />
        <p style={{ textAlign: 'center', fontSize: 14, color: 'var(--text-muted)' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--h-primary)', fontWeight: 600, textDecoration: 'none' }}>Sign in →</Link>
        </p>
      </div>
    </div>
  );
}
