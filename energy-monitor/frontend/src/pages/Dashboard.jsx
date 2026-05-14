import React, { useState, useEffect } from 'react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import { getStats, seedData } from '../utils/api';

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

export default function Dashboard({ user }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const fetchStats = async () => {
    try {
      const res = await getStats();
      setStats(res.data.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try { await seedData(); await fetchStats(); }
    catch (e) { alert('Seed failed: ' + e.message); }
    finally { setSeeding(false); }
  };

  useEffect(() => { fetchStats(); const t = setInterval(fetchStats, 30000); return () => clearInterval(t); }, []);

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  const hourlyChartData = stats?.hourlyData?.map(d => ({
    time: `${String(d.hour).padStart(2, '0')}:00`,
    power: d.avgPower
  })) || [];

  const colors = ['#00d4b4', '#4d9fff', '#ffb347', '#ff4d6d', '#52e5a0', '#c084fc'];
  const budgetPct = stats?.budgetUsedPct;
  const budgetColor = budgetPct > 90 ? 'var(--danger)' : budgetPct > 70 ? 'var(--warning)' : 'var(--accent)';

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Energy Dashboard</h2>
          <p>Welcome back, {user?.name || 'User'} — Real-time electricity monitoring</p>
        </div>
        <div className="header-actions">
          <span className="live-dot">Live</span>
          <button className="btn btn-outline btn-sm" onClick={handleSeed} disabled={seeding}>
            {seeding ? '⏳ Seeding…' : '🌱 Load Demo Data'}
          </button>
        </div>
      </div>

      <div className="page-body">
        {/* Stat Cards */}
        <div className="stat-grid">
          <div className="stat-card teal">
            <div className="stat-label">Total Devices</div>
            <div className="stat-value teal">{stats?.totalDevices ?? 0}</div>
            <div className="stat-sub">{stats?.activeDevices ?? 0} active</div>
            <div className="stat-icon">⚡</div>
          </div>
          <div className="stat-card blue">
            <div className="stat-label">Energy Today</div>
            <div className="stat-value blue">{stats?.totalEnergyToday ?? '0'}</div>
            <div className="stat-sub">kWh — Week: {stats?.totalEnergyWeek ?? 0} kWh</div>
            <div className="stat-icon">📊</div>
          </div>
          <div className="stat-card orange">
            <div className="stat-label">Monthly Energy</div>
            <div className="stat-value orange">{stats?.totalEnergyMonth ?? 0}</div>
            <div className="stat-sub">kWh — Avg Power: {stats?.avgPower ?? 0}W</div>
            <div className="stat-icon">🔌</div>
          </div>
          <div className="stat-card red">
            <div className="stat-label">Monthly Cost</div>
            <div className="stat-value red">${stats?.estimatedCostMonth ?? '0.00'}</div>
            <div className="stat-sub">Today: ${stats?.estimatedCostToday ?? '0.00'}</div>
            <div className="stat-icon">💰</div>
          </div>
        </div>

        {/* Budget tracker */}
        {stats?.budget && (
          <div className="card" style={{ marginBottom: 20, padding: '16px 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>🎯</span>
                <span style={{ fontWeight: 600, fontSize: 13 }}>Monthly Budget Tracker</span>
              </div>
              <div style={{ display: 'flex', gap: 16, fontSize: 13 }}>
                <span style={{ color: 'var(--text-muted)' }}>Budget: <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--mono)' }}>${stats.budget.amount}</span></span>
                <span style={{ color: 'var(--text-muted)' }}>Spent: <span style={{ color: budgetColor, fontFamily: 'var(--mono)', fontWeight: 600 }}>${stats.estimatedCostMonth}</span></span>
                <span className={`badge ${budgetPct > 90 ? 'badge-danger' : budgetPct > 70 ? 'badge-warning' : 'badge-success'}`}>{budgetPct}% used</span>
              </div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 6, height: 8 }}>
              <div style={{ height: 8, borderRadius: 6, background: budgetColor, width: `${budgetPct}%`, transition: 'width 0.5s' }} />
            </div>
          </div>
        )}

        {/* Charts */}
        <div className="chart-row">
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <div className="card-title" style={{ marginBottom: 2 }}>Power Consumption (24h)</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Average watts per hour</div>
              </div>
            </div>
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={hourlyChartData} margin={{ top: 5, right: 10, bottom: 5, left: -10 }}>
                  <defs>
                    <linearGradient id="powerGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00d4b4" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#00d4b4" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="time" tick={{ fill: '#4a5568', fontSize: 11 }} tickLine={false} interval={3} />
                  <YAxis tick={{ fill: '#4a5568', fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="power" name="Power" unit="W" stroke="#00d4b4" strokeWidth={2} fill="url(#powerGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="card-title">Top Consumers (7d)</div>
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats?.topDevices?.slice(0, 6).map(d => ({
                    name: d.name.split(' ').slice(0, 2).join(' '),
                    energy: parseFloat(d.energy.toFixed(1))
                  }))}
                  layout="vertical"
                  margin={{ top: 5, right: 20, bottom: 5, left: -10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                  <XAxis type="number" tick={{ fill: '#4a5568', fontSize: 10 }} tickLine={false} />
                  <YAxis type="category" dataKey="name" tick={{ fill: '#8892a8', fontSize: 11 }} width={90} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="energy" name="Energy" unit=" kWh" radius={[0, 4, 4, 0]}>
                    {stats?.topDevices?.slice(0, 6).map((_, i) => (
                      <Cell key={i} fill={colors[i % colors.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Alerts banner */}
        {stats?.unresolvedAlerts > 0 && (
          <div style={{
            background: 'var(--danger-dim)', border: '1px solid rgba(255,77,109,0.3)',
            borderRadius: 'var(--radius)', padding: '16px 20px',
            display: 'flex', alignItems: 'center', gap: 12
          }}>
            <span style={{ fontSize: 22 }}>🚨</span>
            <div>
              <div style={{ fontWeight: 600, color: 'var(--danger)' }}>
                {stats.unresolvedAlerts} unresolved alert{stats.unresolvedAlerts !== 1 ? 's' : ''}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                Check the Alerts tab for details
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
