import React, { useState, useEffect } from 'react';
import { getAlerts, resolveAlert } from '../utils/api';

const ALERT_META = {
  high_consumption: { icon: '⚡', label: 'High Consumption' },
  voltage_spike:    { icon: '⚠️', label: 'Voltage Spike' },
  overload:         { icon: '🔴', label: 'Overload' },
  low_power_factor: { icon: '📉', label: 'Low Power Factor' }
};

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await getAlerts();
      setAlerts(res.data.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, []);

  const handleResolve = async (id) => {
    try {
      await resolveAlert(id);
      setAlerts(prev => prev.filter(a => a._id !== id));
    } catch (e) { alert('Failed to resolve'); }
  };

  const grouped = { critical: [], high: [], medium: [], low: [] };
  alerts.forEach(a => { if (grouped[a.severity]) grouped[a.severity].push(a); });

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Alerts</h2>
          <p>{alerts.length} active alert{alerts.length !== 1 ? 's' : ''}</p>
        </div>
        <span className="live-dot">Auto-refresh 15s</span>
      </div>

      <div className="page-body">
        {alerts.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <div style={{ fontSize: 48 }}>✅</div>
              <div style={{ fontSize: 16, fontWeight: 600, marginTop: 12 }}>All Clear</div>
              <p>No active alerts. System is operating normally.</p>
            </div>
          </div>
        ) : (
          Object.entries(grouped).map(([severity, items]) =>
            items.length > 0 && (
              <div key={severity} style={{ marginBottom: 28 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <div className={`badge ${severity === 'critical' ? 'badge-danger' : severity === 'high' ? 'badge-warning' : 'badge-info'}`}
                    style={{ textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {severity}
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{items.length} alert{items.length !== 1 ? 's' : ''}</span>
                </div>

                {items.map(a => {
                  const meta = ALERT_META[a.type] || { icon: '🔔', label: a.type };
                  return (
                    <div key={a._id} className={`alert-item ${severity}`}>
                      <div className="alert-icon">{meta.icon}</div>
                      <div style={{ flex: 1 }}>
                        <div className="alert-title">{a.message}</div>
                        <div className="alert-meta">
                          <span style={{ marginRight: 12 }}>📍 {a.deviceName}</span>
                          <span style={{ marginRight: 12 }}>🏷️ {meta.label}</span>
                          <span>🕐 {new Date(a.timestamp).toLocaleString()}</span>
                        </div>
                      </div>
                      <button className="btn btn-outline btn-sm" onClick={() => handleResolve(a._id)}>
                        ✓ Resolve
                      </button>
                    </div>
                  );
                })}
              </div>
            )
          )
        )}
      </div>
    </div>
  );
}
