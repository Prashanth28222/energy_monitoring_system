import React, { useState, useEffect } from 'react';
import './index.css';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Devices from './pages/Devices';
import Readings from './pages/Readings';
import Analytics from './pages/Analytics';
import BillCalculator from './pages/BillCalculator';
import Recommendations from './pages/Recommendations';
import Alerts from './pages/Alerts';
import { getAlerts } from './utils/api';

const NAV = [
  { key: 'dashboard',       label: 'Dashboard',        icon: '📊', section: 'Main' },
  { key: 'analytics',       label: 'Analytics',         icon: '📈', section: 'Main' },
  { key: 'devices',         label: 'Appliances',        icon: '🔌', section: 'Main' },
  { key: 'readings',        label: 'Readings',          icon: '📋', section: 'Main' },
  { key: 'bill',            label: 'Bill Calculator',   icon: '💰', section: 'Finance' },
  { key: 'recommendations', label: 'Recommendations',   icon: '💡', section: 'Finance' },
  { key: 'alerts',          label: 'Alerts',            icon: '🚨', section: 'Finance' },
];

export default function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ew_user')); } catch { return null; }
  });
  const [page, setPage] = useState('dashboard');
  const [alertCount, setAlertCount] = useState(0);
  const [dbStatus, setDbStatus] = useState('checking');

  useEffect(() => {
    if (!user) return;
    const checkAlerts = async () => {
      try {
        const res = await getAlerts();
        setAlertCount(res.data.data.length);
        setDbStatus('connected');
      } catch {
        setDbStatus('disconnected');
      }
    };
    checkAlerts();
    const t = setInterval(checkAlerts, 20000);
    return () => clearInterval(t);
  }, [user]);

  const handleLogin = (u) => setUser(u);
  const handleLogout = () => {
    localStorage.removeItem('ew_token');
    localStorage.removeItem('ew_user');
    setUser(null);
    setPage('dashboard');
  };

  if (!user) return <Login onLogin={handleLogin} />;

  const sections = [...new Set(NAV.map(n => n.section))];

  const pages = {
    dashboard: <Dashboard user={user} />,
    analytics: <Analytics />,
    devices: <Devices />,
    readings: <Readings />,
    bill: <BillCalculator />,
    recommendations: <Recommendations />,
    alerts: <Alerts />
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-icon">⚡</div>
          <h1>EnergyWatch</h1>
          <p>Monitoring System</p>
        </div>

        <nav className="sidebar-nav">
          {sections.map(section => (
            <div key={section}>
              <div className="nav-section-label">{section}</div>
              {NAV.filter(n => n.section === section).map(n => (
                <div
                  key={n.key}
                  className={`nav-item ${page === n.key ? 'active' : ''}`}
                  onClick={() => setPage(n.key)}
                >
                  <span className="nav-icon">{n.icon}</span>
                  {n.label}
                  {n.key === 'alerts' && alertCount > 0 && (
                    <span className="nav-badge">{alertCount}</span>
                  )}
                </div>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div style={{ padding: '0 4px 10px', fontSize: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', marginBottom: 6 }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%', background: 'var(--accent-dim)',
                border: '1px solid var(--border-accent)', display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: 12, color: 'var(--accent)', fontWeight: 600
              }}>
                {user.name?.charAt(0).toUpperCase()}
              </div>
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <div style={{ color: 'var(--text-primary)', fontWeight: 500, fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>{user.role}</div>
              </div>
              <button className="btn-ghost" onClick={handleLogout} title="Logout" style={{ fontSize: 14, padding: '4px 6px' }}>⎋</button>
            </div>
          </div>
          <div className="status-indicator">
            <div className={`dot ${dbStatus === 'connected' ? 'green' : 'red'}`} />
            <span>{dbStatus === 'connected' ? 'MongoDB Connected' : 'DB Disconnected'}</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        {pages[page]}
      </main>
    </div>
  );
}
