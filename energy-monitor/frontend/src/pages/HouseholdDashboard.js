// src/pages/HouseholdDashboard.js
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth, API } from '../context/AuthContext';
import Sidebar from '../components/shared/Sidebar';
import Topbar from '../components/shared/Topbar';
import LiveMeter from '../components/household/LiveMeter';
import {
  WeeklyBarChart, MonthlyLineChart, ApplianceDoughnut, ForecastChart
} from '../components/household/EnergyCharts';

const APPLIANCES = [
  'Air Conditioner', 'Refrigerator', 'Washing Machine', 'Dishwasher',
  'Water Heater', 'Microwave', 'Television', 'Computer/Laptop',
  'Lighting', 'Fan', 'Iron', 'Vacuum Cleaner', 'Electric Oven',
  'Water Pump', 'Other'
];

export default function HouseholdDashboard() {
  const { user, updateSettings } = useAuth();
  const [tab, setTab] = useState('dashboard');
  const [analysis, setAnalysis] = useState(null);
  const [logs, setLogs] = useState([]);
  const [applianceBreakdown, setApplianceBreakdown] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [bill, setBill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [energyForm, setEnergyForm] = useState({ energyUsage: '', notes: '' });
  const [applianceForm, setApplianceForm] = useState({ applianceName: 'Air Conditioner', energyUsage: '', hoursUsed: '', wattage: '' });
  const [settingsForm, setSettingsForm] = useState({ electricityRate: user?.electricityRate || 7, monthlyBudget: user?.monthlyBudget || 2000 });
  const [formMsg, setFormMsg] = useState('');
  const [chartTab, setChartTab] = useState('weekly');

  const fetchAll = useCallback(async () => {
    try {
      const [analysisRes, logsRes, appRes, recRes, billRes] = await Promise.all([
        API.get('/energy/analysis'),
        API.get('/energy/logs?limit=10'),
        API.get('/appliances/breakdown'),
        API.get('/energy/recommendations'),
        API.get('/reports/bill'),
      ]);
      setAnalysis(analysisRes.data.analysis);
      setLogs(logsRes.data.logs);
      setApplianceBreakdown(appRes.data.breakdown);
      setRecommendations(recRes.data.recommendations);
      setBill(billRes.data.bill);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const logEnergy = async e => {
    e.preventDefault();
    setFormMsg('');
    try {
      await API.post('/energy/log', { energyUsage: parseFloat(energyForm.energyUsage), notes: energyForm.notes });
      setEnergyForm({ energyUsage: '', notes: '' });
      setFormMsg('✅ Energy logged successfully!');
      fetchAll();
    } catch { setFormMsg('❌ Failed to log energy'); }
  };

  const logAppliance = async e => {
    e.preventDefault();
    try {
      await API.post('/appliances/log', { ...applianceForm, energyUsage: parseFloat(applianceForm.energyUsage), hoursUsed: parseFloat(applianceForm.hoursUsed) });
      setFormMsg('✅ Appliance logged!');
      fetchAll();
    } catch { setFormMsg('❌ Failed'); }
  };

  const saveSettings = async e => {
    e.preventDefault();
    try {
      await updateSettings(settingsForm);
      setFormMsg('✅ Settings saved!');
    } catch { setFormMsg('❌ Failed to save'); }
  };

  const downloadCSV = async (type) => {
    const res = await fetch(`/api/reports/download-csv?type=${type}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('em_token')}` }
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `${type}-report.csv`; a.click();
  };

  const fmt = (n, d = 1) => n != null ? parseFloat(n).toFixed(d) : '--';
  const currency = n => `₹${fmt(n, 0)}`;

  const budgetPct = analysis ? Math.min(analysis.budgetUsed, 100) : 0;
  const budgetColor = budgetPct > 90 ? '#ef4444' : budgetPct > 70 ? '#eab308' : 'var(--h-primary)';

  const pages = {
    dashboard: (
      <div className="animate-in">
        {/* Stat cards */}
        <div className="stat-grid">
          {[
            { icon: '⚡', label: 'Monthly Usage', value: `${fmt(analysis?.monthlyUsage)} kWh`, change: '+2.3% vs last month', dir: 'up', color: '#00d4aa', bg: 'rgba(0,212,170,0.1)' },
            { icon: '💰', label: 'Monthly Cost', value: currency(analysis?.monthlyCost), change: `Rate: ₹${user?.electricityRate}/kWh`, dir: 'neutral', color: '#ff6b35', bg: 'rgba(255,107,53,0.1)' },
            { icon: '📅', label: 'Daily Average', value: `${fmt(analysis?.dailyAverage)} kWh`, change: 'Based on all logs', dir: 'neutral', color: '#a78bfa', bg: 'rgba(167,139,250,0.1)' },
            { icon: '🎯', label: 'Budget Used', value: `${fmt(budgetPct, 0)}%`, change: `₹${fmt(analysis?.budgetRemaining, 0)} remaining`, dir: budgetPct > 80 ? 'up' : 'down', color: budgetColor, bg: `${budgetColor}18` },
          ].map((s, i) => (
            <div key={i} className="stat-card" style={{ '--accent-color': s.color }}>
              <div className="stat-icon" style={{ background: s.bg, color: s.color }}>{s.icon}</div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
              <div className="stat-change" style={{ color: s.color, fontSize: 11 }}>{s.change}</div>
            </div>
          ))}
        </div>

        {/* Budget progress */}
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
            <span style={{ fontWeight: 600, fontSize: 14 }}>Monthly Budget Tracker</span>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{currency(analysis?.monthlyCost)} / {currency(analysis?.budget)}</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${budgetPct}%`, background: `linear-gradient(90deg, ${budgetColor}, ${budgetColor}aa)` }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 12, color: 'var(--text-muted)' }}>
            <span>{budgetPct.toFixed(0)}% used</span>
            <span style={{ color: budgetPct > 90 ? '#ef4444' : 'var(--text-muted)' }}>
              {budgetPct > 90 ? '⚠️ Budget almost exceeded!' : `${currency(analysis?.budgetRemaining)} left`}
            </span>
          </div>
        </div>

        {/* Live Meter + Log Form */}
        <div className="grid-2" style={{ marginBottom: 20 }}>
          <LiveMeter onLog={fetchAll} />
          <div className="card">
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 16 }}>📝 Log Energy Usage</div>
            {formMsg && <div className={`alert ${formMsg.startsWith('✅') ? 'alert-success' : 'alert-error'}`}>{formMsg}</div>}
            <form onSubmit={logEnergy}>
              <div className="form-group">
                <label className="form-label">Energy Usage (kWh)</label>
                <input type="number" step="0.01" min="0" className="form-input" placeholder="e.g. 2.5"
                  value={energyForm.energyUsage} onChange={e => setEnergyForm(f => ({ ...f, energyUsage: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Notes (optional)</label>
                <input className="form-input" placeholder="e.g. Peak hour usage"
                  value={energyForm.notes} onChange={e => setEnergyForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>⚡ Log Energy</button>
            </form>

            <div className="divider" />

            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 14 }}>🔌 Log Appliance</div>
            <form onSubmit={logAppliance}>
              <div className="form-group">
                <label className="form-label">Appliance</label>
                <select className="form-select" value={applianceForm.applianceName}
                  onChange={e => setApplianceForm(f => ({ ...f, applianceName: e.target.value }))}>
                  {APPLIANCES.map(a => <option key={a}>{a}</option>)}
                </select>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">kWh Used</label>
                  <input type="number" step="0.01" min="0" className="form-input" placeholder="0.0"
                    value={applianceForm.energyUsage} onChange={e => setApplianceForm(f => ({ ...f, energyUsage: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Hours Used</label>
                  <input type="number" step="0.5" min="0" className="form-input" placeholder="1"
                    value={applianceForm.hoursUsed} onChange={e => setApplianceForm(f => ({ ...f, hoursUsed: e.target.value }))} />
                </div>
              </div>
              <button type="submit" className="btn btn-outline" style={{ width: '100%', justifyContent: 'center' }}>🔌 Log Appliance</button>
            </form>
          </div>
        </div>

        {/* Charts */}
        <div className="grid-2">
          <div className="chart-container">
            <div className="chart-header">
              <div className="chart-title">Appliance Breakdown</div>
            </div>
            <ApplianceDoughnut data={applianceBreakdown} />
          </div>
          <div className="chart-container">
            <div className="chart-header">
              <div className="chart-title">Weekly Usage</div>
            </div>
            <WeeklyBarChart data={analysis?.weeklySummary} />
          </div>
        </div>
      </div>
    ),

    charts: (
      <div className="animate-in">
        <div className="tabs">
          {['weekly', 'monthly', 'forecast'].map(t => (
            <button key={t} className={`tab-btn ${chartTab === t ? 'active' : ''}`} onClick={() => setChartTab(t)}>
              {t === 'weekly' ? '📅 Weekly' : t === 'monthly' ? '📆 Monthly' : '🔮 Forecast'}
            </button>
          ))}
        </div>
        <div className="chart-container">
          <div className="chart-header">
            <div className="chart-title">
              {chartTab === 'weekly' ? '7-Day Energy Summary' : chartTab === 'monthly' ? 'Monthly Usage Trend' : '7-Day Forecast'}
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => downloadCSV('energy')}>📥 Export CSV</button>
          </div>
          <div style={{ height: 280, padding: '8px 0' }}>
            {chartTab === 'weekly' && <WeeklyBarChart data={analysis?.weeklySummary} />}
            {chartTab === 'monthly' && <MonthlyLineChart data={analysis?.monthlySummary} />}
            {chartTab === 'forecast' && <ForecastChart data={analysis?.forecast} />}
          </div>
        </div>
      </div>
    ),

    appliances: (
      <div className="animate-in">
        <div className="grid-2">
          <div className="chart-container">
            <div className="chart-header"><div className="chart-title">Appliance Energy Share</div></div>
            <ApplianceDoughnut data={applianceBreakdown} />
          </div>
          <div className="card">
            <div className="chart-header"><div className="chart-title">Top Energy Consumers</div></div>
            {applianceBreakdown.length === 0 ? (
              <div className="empty-state"><div className="empty-state-icon">🔌</div><div className="empty-state-text">No appliance data yet</div></div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {applianceBreakdown.slice(0, 7).map((a, i) => {
                  const pct = applianceBreakdown[0]?.totalEnergy ? (a.totalEnergy / applianceBreakdown[0].totalEnergy * 100) : 0;
                  const colors = ['#00d4aa','#ff6b35','#a78bfa','#38bdf8','#fb923c','#34d399','#f472b6'];
                  return (
                    <div key={i}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 13 }}>
                        <span style={{ fontWeight: 600 }}>{a._id}</span>
                        <span style={{ color: 'var(--text-muted)' }}>{a.totalEnergy?.toFixed(2)} kWh · {currency(a.totalCost)}</span>
                      </div>
                      <div className="progress-bar" style={{ height: 6 }}>
                        <div className="progress-fill" style={{ width: `${pct}%`, background: colors[i] }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        <div className="card" style={{ marginTop: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
            <div className="chart-title">Add Appliance Log</div>
          </div>
          <form onSubmit={logAppliance} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: 12, alignItems: 'end' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Appliance</label>
              <select className="form-select" value={applianceForm.applianceName} onChange={e => setApplianceForm(f => ({ ...f, applianceName: e.target.value }))}>
                {APPLIANCES.map(a => <option key={a}>{a}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">kWh</label>
              <input type="number" step="0.01" className="form-input" placeholder="0.0" value={applianceForm.energyUsage} onChange={e => setApplianceForm(f => ({ ...f, energyUsage: e.target.value }))} required />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Hours</label>
              <input type="number" step="0.5" className="form-input" placeholder="1" value={applianceForm.hoursUsed} onChange={e => setApplianceForm(f => ({ ...f, hoursUsed: e.target.value }))} />
            </div>
            <button type="submit" className="btn btn-primary">Add</button>
          </form>
        </div>
      </div>
    ),

    bill: (
      <div className="animate-in">
        {bill ? (
          <div className="grid-2">
            <div className="card">
              <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 20 }}>💰 Monthly Electricity Bill</div>
              {[
                { label: 'Total Units Consumed', value: `${bill.totalUsage} kWh` },
                { label: 'Energy Charge', value: currency(bill.energyCharge), sub: `@ ₹${bill.rate}/kWh` },
                { label: 'Fixed Charge', value: currency(bill.fixedCharge) },
                { label: 'Taxes (5%)', value: currency(bill.taxes) },
                { label: 'Subsidy Discount', value: `-${currency(bill.subsidyDiscount)}`, color: '#22c55e' },
              ].map((row, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border)', fontSize: 14 }}>
                  <span style={{ color: 'var(--text-muted)' }}>{row.label}{row.sub && <span style={{ fontSize: 11, marginLeft: 6, color: 'var(--text-muted)' }}>{row.sub}</span>}</span>
                  <span style={{ fontWeight: 600, color: row.color || 'var(--text)' }}>{row.value}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 0 0', fontSize: 18, fontWeight: 700 }}>
                <span>Total Bill</span>
                <span style={{ color: 'var(--h-primary)' }}>{currency(bill.finalBill)}</span>
              </div>
              <div style={{ marginTop: 16 }}>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${Math.min(bill.budgetUsed, 100)}%`, background: bill.budgetUsed > 90 ? '#ef4444' : 'var(--h-primary)' }} />
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                  {bill.budgetUsed}% of ₹{bill.budget} budget used
                </div>
              </div>
            </div>
            <div className="card">
              <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 16 }}>🔌 Cost by Appliance</div>
              {bill.applianceBreakdown?.length === 0 ? (
                <div className="empty-state"><div className="empty-state-text">No appliance data</div></div>
              ) : (
                bill.applianceBreakdown?.slice(0, 8).map((a, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                    <span>{a._id}</span>
                    <span style={{ fontWeight: 600, color: 'var(--h-primary)' }}>{currency(a.cost)}</span>
                  </div>
                ))
              )}
              <button className="btn btn-outline btn-sm" style={{ marginTop: 16, width: '100%', justifyContent: 'center' }} onClick={() => downloadCSV('appliance')}>
                📥 Download Appliance CSV
              </button>
            </div>
          </div>
        ) : <div className="card"><div className="empty-state"><div className="empty-state-icon">💰</div><div className="empty-state-text">Loading bill data...</div></div></div>}
      </div>
    ),

    recommendations: (
      <div className="animate-in">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
          {recommendations.map((r, i) => (
            <div key={i} className="card" style={{ borderLeft: `3px solid ${r.priority === 'high' ? '#ef4444' : r.priority === 'medium' ? '#eab308' : '#22c55e'}` }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>{r.icon}</div>
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 8 }}>{r.title}</div>
              <div style={{ fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: 12 }}>{r.tip}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className={`badge ${r.priority === 'high' ? 'badge-danger' : r.priority === 'medium' ? 'badge-warning' : 'badge-success'}`}>
                  {r.priority} priority
                </span>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#22c55e' }}>{r.saving}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    ),

    logs: (
      <div className="animate-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
          <div className="section-title">Energy Logs</div>
          <button className="btn btn-outline btn-sm" onClick={() => downloadCSV('energy')}>📥 Download CSV</button>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Date & Time</th><th>Energy (kWh)</th><th>Cost (₹)</th><th>Source</th><th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>No logs yet. Start logging energy!</td></tr>
              ) : logs.map((log, i) => (
                <tr key={i}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{new Date(log.timestamp).toLocaleString('en-IN')}</td>
                  <td><span style={{ fontWeight: 700, color: 'var(--h-primary)' }}>{log.energyUsage}</span></td>
                  <td>{currency(log.cost)}</td>
                  <td><span className={`badge ${log.source === 'simulated' ? 'badge-info' : 'badge-primary'}`}>{log.source}</span></td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{log.notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    ),

    settings: (
      <div className="animate-in">
        <div style={{ maxWidth: 540 }}>
          <div className="card">
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 20 }}>⚙️ Settings & Preferences</div>
            {formMsg && <div className={`alert ${formMsg.startsWith('✅') ? 'alert-success' : 'alert-error'}`}>{formMsg}</div>}
            <form onSubmit={saveSettings}>
              <div className="form-group">
                <label className="form-label">Electricity Rate (₹ per kWh)</label>
                <input type="number" step="0.1" min="0" className="form-input"
                  value={settingsForm.electricityRate}
                  onChange={e => setSettingsForm(f => ({ ...f, electricityRate: parseFloat(e.target.value) }))} />
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 5 }}>Check your electricity bill for the exact rate</div>
              </div>
              <div className="form-group">
                <label className="form-label">Monthly Budget (₹)</label>
                <input type="number" step="100" min="0" className="form-input"
                  value={settingsForm.monthlyBudget}
                  onChange={e => setSettingsForm(f => ({ ...f, monthlyBudget: parseFloat(e.target.value) }))} />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>Save Settings</button>
            </form>
          </div>

          <div className="card" style={{ marginTop: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 16 }}>📊 Account Info</div>
            {[
              { label: 'Username', value: user?.username },
              { label: 'Email', value: user?.email },
              { label: 'Role', value: user?.role },
              { label: 'Member since', value: new Date(user?.createdAt || Date.now()).toLocaleDateString('en-IN') },
            ].map((row, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: 14 }}>
                <span style={{ color: 'var(--text-muted)' }}>{row.label}</span>
                <span style={{ fontWeight: 600 }}>{row.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),

    live: (
      <div className="animate-in">
        <div style={{ maxWidth: 600 }}>
          <LiveMeter onLog={fetchAll} />
          <div className="card" style={{ marginTop: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 16 }}>📊 Recent Readings</div>
            <div className="table-wrapper">
              <table>
                <thead><tr><th>Time</th><th>kWh</th><th>Cost</th><th>Source</th></tr></thead>
                <tbody>
                  {logs.slice(0, 5).map((log, i) => (
                    <tr key={i}>
                      <td style={{ fontSize: 12, fontFamily: 'var(--font-mono)' }}>{new Date(log.timestamp).toLocaleTimeString('en-IN')}</td>
                      <td style={{ fontWeight: 700, color: 'var(--h-primary)' }}>{log.energyUsage}</td>
                      <td>{currency(log.cost)}</td>
                      <td><span className="badge badge-info">{log.source}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    )
  };

  const tabTitles = {
    dashboard: { title: `Good ${new Date().getHours() < 12 ? 'Morning' : 'Evening'}, ${user?.username}! 👋`, subtitle: 'Here\'s your energy overview' },
    charts: { title: 'Energy Analytics', subtitle: 'Detailed usage charts and forecasting' },
    appliances: { title: 'Appliance Tracker', subtitle: 'Monitor individual appliance consumption' },
    bill: { title: 'Bill & Budget', subtitle: 'Monthly electricity bill breakdown' },
    recommendations: { title: 'Energy Recommendations', subtitle: 'Personalized tips to reduce consumption' },
    logs: { title: 'Energy Logs', subtitle: 'Complete history of your energy usage' },
    settings: { title: 'Settings', subtitle: 'Customize your account preferences' },
    live: { title: 'Live Meter', subtitle: 'Real-time energy monitoring' },
  };

  return (
    <div className="app-layout">
      <Sidebar activeTab={tab} setActiveTab={setTab} />
      <div className="main-content">
        <Topbar title={tabTitles[tab]?.title} subtitle={tabTitles[tab]?.subtitle} />
        <div className="page-content">
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><div className="loader-ring" /></div>
          ) : (pages[tab] || pages.dashboard)}
        </div>
      </div>
    </div>
  );
}
