import React, { useState, useEffect } from 'react';
import { getRecommendations } from '../utils/api';

const PRIORITY_STYLES = {
  high: { badge: 'badge-danger', border: 'rgba(255,77,109,0.3)', bg: 'var(--danger-dim)' },
  medium: { badge: 'badge-warning', border: 'rgba(255,179,71,0.3)', bg: 'var(--warning-dim)' },
  low: { badge: 'badge-info', border: 'rgba(77,159,255,0.2)', bg: 'var(--info-dim)' }
};

export default function Recommendations() {
  const [recs, setRecs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getRecommendations()
      .then(r => setRecs(r.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  const high = recs.filter(r => r.priority === 'high');
  const medium = recs.filter(r => r.priority === 'medium');
  const low = recs.filter(r => r.priority === 'low');

  const Section = ({ label, items }) => {
    if (items.length === 0) return null;
    const s = PRIORITY_STYLES[items[0].priority];
    return (
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <span className={`badge ${s.badge}`} style={{ textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</span>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{items.length} recommendation{items.length !== 1 ? 's' : ''}</span>
        </div>
        {items.map(rec => (
          <div key={rec.id} style={{
            display: 'flex', gap: 16, padding: 18, borderRadius: 10, marginBottom: 10,
            border: `1px solid ${s.border}`, background: s.bg
          }}>
            <div style={{ fontSize: 26, flexShrink: 0, marginTop: 2 }}>{rec.icon}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{rec.title}</div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 8 }}>{rec.detail}</div>
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '4px 10px', background: 'rgba(0,212,180,0.1)',
                border: '1px solid rgba(0,212,180,0.25)', borderRadius: 20,
                fontSize: 12, color: 'var(--accent)', fontWeight: 500
              }}>
                💚 Potential saving: {rec.saving}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Smart Recommendations</h2>
          <p>AI-powered energy-saving suggestions based on your usage</p>
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          {recs.length} total recommendations
        </div>
      </div>

      <div className="page-body">
        {recs.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <div style={{ fontSize: 48 }}>🤖</div>
              <div style={{ fontSize: 16, fontWeight: 600, marginTop: 12 }}>No recommendations yet</div>
              <p>Load demo data and usage readings to generate smart recommendations.</p>
            </div>
          </div>
        ) : (
          <>
            {/* Summary cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 28 }}>
              {[
                { label: 'High Priority', count: high.length, color: 'var(--danger)', icon: '🚨' },
                { label: 'Medium Priority', count: medium.length, color: 'var(--warning)', icon: '⚠️' },
                { label: 'Low Priority', count: low.length, color: 'var(--info)', icon: '💡' },
              ].map((item, i) => (
                <div key={i} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ fontSize: 28 }}>{item.icon}</div>
                  <div>
                    <div style={{ fontSize: 24, fontWeight: 700, fontFamily: 'var(--mono)', color: item.color }}>{item.count}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>{item.label}</div>
                  </div>
                </div>
              ))}
            </div>

            <Section label="High Priority" items={high} />
            <Section label="Medium Priority" items={medium} />
            <Section label="Low Priority" items={low} />
          </>
        )}
      </div>
    </div>
  );
}
