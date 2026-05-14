import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import { getAnalytics } from '../utils/api';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div style={{ background: '#1c2234', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '10px 14px', fontSize: 12 }}>
        <p style={{ color: '#8892a8', marginBottom: 4 }}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color, fontWeight: 600 }}>{p.name}: {p.value}{p.unit || ''}</p>
        ))}
      </div>
    );
  }
  return null;
};

const COLORS = ['#00d4b4', '#4d9fff', '#ffb347', '#ff4d6d', '#52e5a0', '#c084fc', '#f97316', '#06b6d4'];

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('daily');

  useEffect(() => {
    getAnalytics()
      .then(r => setData(r.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (!data) return <div className="loading"><p style={{ color: 'var(--text-muted)' }}>No analytics data available. Load demo data first.</p></div>;

  const chartData = data[tab] || [];
  const tabLabels = { daily: 'Last 7 Days', weekly: 'Last 4 Weeks', monthly: 'Last 6 Months' };

  const totalEnergy = data.applianceBreakdown.reduce((s, a) => s + a.energy, 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Analytics</h2>
          <p>Daily, weekly & monthly energy usage analysis</p>
        </div>
      </div>

      <div className="page-body">
        {/* Period Tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
          {['daily', 'weekly', 'monthly'].map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`btn ${tab === t ? 'btn-primary' : 'btn-outline'}`}>
              {t === 'daily' ? '📅 Daily' : t === 'weekly' ? '📆 Weekly' : '🗓️ Monthly'}
            </button>
          ))}
        </div>

        {/* Period Chart */}
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <div className="card-title" style={{ marginBottom: 2 }}>Energy Consumption — {tabLabels[tab]}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>kWh consumed and estimated cost ($)</div>
            </div>
          </div>
          {chartData.length === 0 ? (
            <div className="empty-state"><p>No data for this period. Load demo data from Dashboard.</p></div>
          ) : (
            <div style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 20, bottom: 30, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="label" tick={{ fill: '#8892a8', fontSize: 11 }} tickLine={false} angle={-30} textAnchor="end" />
                  <YAxis yAxisId="left" tick={{ fill: '#4a5568', fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fill: '#4a5568', fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar yAxisId="left" dataKey="energy" name="Energy" unit=" kWh" fill="#00d4b4" radius={[4, 4, 0, 0]} />
                  <Bar yAxisId="right" dataKey="cost" name="Cost" unit=" $" fill="#4d9fff" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Appliance Breakdown */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div className="card">
            <div className="card-title">Appliance-wise Consumption (This Month)</div>
            <div style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.applianceBreakdown} dataKey="energy" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, percent }) => `${name.split(' ').slice(0, 2).join(' ')} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {data.applianceBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => [`${v.toFixed(2)} kWh`, 'Energy']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="card-title">Appliance Cost Breakdown</div>
            <div style={{ marginTop: 4 }}>
              {data.applianceBreakdown.map((a, i) => (
                <div key={i} style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 10, height: 10, borderRadius: 2, background: COLORS[i % COLORS.length] }} />
                      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{a.name}</span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 13, color: COLORS[i % COLORS.length] }}>${a.cost.toFixed(2)}</span>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 6 }}>{a.energy.toFixed(1)} kWh</span>
                    </div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 4, height: 5 }}>
                    <div style={{
                      height: 5, borderRadius: 4,
                      background: COLORS[i % COLORS.length],
                      width: `${totalEnergy > 0 ? (a.energy / totalEnergy) * 100 : 0}%`
                    }} />
                  </div>
                </div>
              ))}
              {data.applianceBreakdown.length === 0 && (
                <div className="empty-state"><p>No appliance data this month.</p></div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
