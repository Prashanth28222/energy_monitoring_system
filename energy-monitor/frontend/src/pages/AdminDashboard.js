// src/pages/AdminDashboard.js
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth, API } from '../context/AuthContext';
import Sidebar from '../components/shared/Sidebar';
import Topbar from '../components/shared/Topbar';
import { GlobalTrendChart } from '../components/household/EnergyCharts';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('all');

  const fetchAll = useCallback(async () => {
    try {
      const [statsRes, usersRes] = await Promise.all([
        API.get('/admin/stats'),
        API.get('/admin/users'),
      ]);
      setStats(statsRes.data.stats);
      setUsers(usersRes.data.users);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const deleteUser = async (id, username) => {
    if (!window.confirm(`Delete user "${username}"? This cannot be undone.`)) return;
    try {
      await API.delete(`/admin/users/${id}`);
      setUsers(u => u.filter(x => x._id !== id));
    } catch { alert('Failed to delete user'); }
  };

  const filteredUsers = users.filter(u => {
    const matchSearch = u.username.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = filterRole === 'all' || u.role === filterRole;
    return matchSearch && matchRole;
  });

  const roleIcon = { household: '🏠', industry: '🏭', admin: '👑' };
  const roleBadge = { household: 'badge-primary', industry: 'badge-warning', admin: 'badge-danger' };

  const pages = {
    dashboard: (
      <div className="animate-in admin-theme">
        <div className="stat-grid">
          {[
            { icon: '👥', label: 'Total Users', value: stats?.totalUsers || 0, sub: `${stats?.householdUsers} household · ${stats?.industryUsers} industry`, color: '#7c3aed', bg: 'rgba(124,58,237,0.1)' },
            { icon: '⚡', label: 'Energy This Month', value: `${parseFloat(stats?.totalEnergyMonth || 0).toFixed(0)} kWh`, sub: 'All users combined', color: '#06b6d4', bg: 'rgba(6,182,212,0.1)' },
            { icon: '💰', label: 'Revenue (Est.)', value: `₹${parseFloat(stats?.totalCostMonth || 0).toFixed(0)}`, sub: 'Total billing', color: '#a78bfa', bg: 'rgba(167,139,250,0.1)' },
            { icon: '🌿', label: 'CO₂ Tracked', value: `${parseFloat(stats?.totalCarbonMonth || 0).toFixed(0)} kg`, sub: 'Industry emissions', color: '#34d399', bg: 'rgba(52,211,153,0.1)' },
          ].map((s, i) => (
            <div key={i} className="stat-card" style={{ '--accent-color': s.color }}>
              <div className="stat-icon" style={{ background: s.bg, color: s.color }}>{s.icon}</div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{s.sub}</div>
            </div>
          ))}
        </div>

        <div className="chart-container" style={{ marginBottom: 20 }}>
          <div className="chart-header">
            <div className="chart-title">📊 Global Consumption Trend (30 Days)</div>
          </div>
          <div style={{ height: 280 }}>
            <GlobalTrendChart data={stats?.dailyTrend} />
          </div>
        </div>

        <div className="grid-2">
          <div className="card">
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 16 }}>👥 User Distribution</div>
            {[
              { role: 'Household', count: stats?.householdUsers || 0, color: '#00d4aa', icon: '🏠' },
              { role: 'Industry', count: stats?.industryUsers || 0, color: '#ff8c00', icon: '🏭' },
              { role: 'Admin', count: (stats?.totalUsers || 0) - (stats?.householdUsers || 0) - (stats?.industryUsers || 0), color: '#7c3aed', icon: '👑' },
            ].map((r, i) => {
              const pct = stats?.totalUsers ? (r.count / stats.totalUsers * 100) : 0;
              return (
                <div key={i} style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 14 }}>
                    <span>{r.icon} {r.role}</span>
                    <span style={{ fontWeight: 700, color: r.color }}>{r.count} users ({pct.toFixed(0)}%)</span>
                  </div>
                  <div className="progress-bar" style={{ height: 6 }}>
                    <div className="progress-fill" style={{ width: `${pct}%`, background: r.color }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="card">
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 16 }}>📊 Platform Highlights</div>
            {[
              { label: 'Industrial Energy Share', value: `${stats?.totalEnergyMonth ? ((stats.industryEnergyMonth / stats.totalEnergyMonth) * 100).toFixed(0) : 0}%` },
              { label: 'Household Energy Share', value: `${stats?.totalEnergyMonth ? (100 - (stats.industryEnergyMonth / stats.totalEnergyMonth) * 100).toFixed(0) : 0}%` },
              { label: 'Avg Cost per kWh', value: '₹7.5' },
              { label: 'Total CO₂ Tracked', value: `${parseFloat(stats?.totalCarbonMonth || 0).toFixed(0)} kg` },
              { label: 'Platform Status', value: '🟢 All Systems Online' },
            ].map((r, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: 14 }}>
                <span style={{ color: 'var(--text-muted)' }}>{r.label}</span>
                <span style={{ fontWeight: 600 }}>{r.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),

    users: (
      <div className="animate-in">
        <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
          <input className="form-input" style={{ maxWidth: 280, margin: 0 }} placeholder="🔍 Search users..." value={search} onChange={e => setSearch(e.target.value)} />
          <select className="form-select" style={{ maxWidth: 160, margin: 0 }} value={filterRole} onChange={e => setFilterRole(e.target.value)}>
            <option value="all">All Roles</option>
            <option value="household">Household</option>
            <option value="industry">Industry</option>
            <option value="admin">Admin</option>
          </select>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: 'var(--text-muted)' }}>
            {filteredUsers.length} of {users.length} users
          </div>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr><th>User</th><th>Email</th><th>Role</th><th>Company</th><th>Rate (₹/kWh)</th><th>Budget (₹)</th><th>Joined</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No users found</td></tr>
              ) : filteredUsers.map((u, i) => (
                <tr key={i}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg, var(--a-primary), var(--a-secondary))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13, color: '#fff', flexShrink: 0 }}>
                        {u.username[0].toUpperCase()}
                      </div>
                      <span style={{ fontWeight: 600 }}>{u.username}</span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{u.email}</td>
                  <td><span className={`badge ${roleBadge[u.role]}`}>{roleIcon[u.role]} {u.role}</span></td>
                  <td style={{ fontSize: 13 }}>{u.companyName || '—'}</td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>{u.electricityRate}</td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>₹{u.monthlyBudget?.toLocaleString()}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
                  <td>
                    {u.role !== 'admin' && (
                      <button className="btn btn-danger btn-sm" onClick={() => deleteUser(u._id, u.username)}>🗑 Delete</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    ),

    analytics: (
      <div className="animate-in">
        <div className="chart-container" style={{ marginBottom: 20 }}>
          <div className="chart-header"><div className="chart-title">Global Energy Trend (Household vs Industrial)</div></div>
          <div style={{ height: 320 }}><GlobalTrendChart data={stats?.dailyTrend} /></div>
        </div>
        <div className="grid-2">
          {[
            { label: 'Household Consumption', value: `${(parseFloat(stats?.totalEnergyMonth || 0) - parseFloat(stats?.industryEnergyMonth || 0)).toFixed(0)} kWh`, icon: '🏠', color: '#00d4aa' },
            { label: 'Industrial Consumption', value: `${parseFloat(stats?.industryEnergyMonth || 0).toFixed(0)} kWh`, icon: '🏭', color: '#ff8c00' },
            { label: 'Total Platform Revenue', value: `₹${parseFloat(stats?.totalCostMonth || 0).toFixed(0)}`, icon: '💰', color: '#a78bfa' },
            { label: 'Carbon Emissions Tracked', value: `${parseFloat(stats?.totalCarbonMonth || 0).toFixed(0)} kg CO₂`, icon: '🌿', color: '#34d399' },
          ].map((s, i) => (
            <div key={i} className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 52, height: 52, borderRadius: 14, background: `${s.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0 }}>{s.icon}</div>
              <div>
                <div style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    ),

    reports: (
      <div className="animate-in">
        <div className="card">
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 20 }}>📊 Platform Reports</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
            {[
              { icon: '👥', title: 'User Report', sub: `${users.length} registered users` },
              { icon: '⚡', title: 'Energy Report', sub: `${parseFloat(stats?.totalEnergyMonth || 0).toFixed(0)} kWh this month` },
              { icon: '🌿', title: 'Carbon Report', sub: `${parseFloat(stats?.totalCarbonMonth || 0).toFixed(0)} kg CO₂ tracked` },
            ].map((r, i) => (
              <div key={i} className="card" style={{ background: 'var(--bg-card2)', textAlign: 'center' }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>{r.icon}</div>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>{r.title}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>{r.sub}</div>
                <button className="btn btn-outline btn-sm" style={{ width: '100%', justifyContent: 'center' }}>📥 Generate</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  };

  const tabTitles = {
    dashboard: { title: '👑 Admin Console', subtitle: 'Global platform overview' },
    users: { title: 'User Management', subtitle: 'View and manage all users' },
    analytics: { title: 'Global Analytics', subtitle: 'Platform-wide energy statistics' },
    reports: { title: 'Reports', subtitle: 'Export and generate platform reports' },
  };

  return (
    <div className="app-layout admin-theme">
      <Sidebar activeTab={tab} setActiveTab={setTab} />
      <div className="main-content">
        <Topbar title={tabTitles[tab]?.title} subtitle={tabTitles[tab]?.subtitle} />
        <div className="page-content">
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><div className="loader-ring" style={{ borderTopColor: 'var(--a-primary)' }} /></div>
          ) : (pages[tab] || pages.dashboard)}
        </div>
      </div>
    </div>
  );
}
