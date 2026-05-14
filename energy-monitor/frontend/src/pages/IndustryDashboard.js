// src/pages/IndustryDashboard.js
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth, API } from '../context/AuthContext';
import Sidebar from '../components/shared/Sidebar';
import Topbar from '../components/shared/Topbar';
import { DepartmentBarChart, ShiftPieChart } from '../components/household/EnergyCharts';
 
const DEPARTMENTS = ['Production','Assembly','Packaging','HVAC','Lighting','IT/Servers','Compressors','Pumps','Conveyors','Welding','Quality Control','Warehouse','Administration','Other'];
const MACHINES_LIST = ['CNC Machine','Hydraulic Press','Air Compressor','Conveyor Belt','Welding Robot','Injection Molder','Boiler','Cooling Tower','Generator','Pump Station','Custom'];
 
export default function IndustryDashboard() {
  const { user, updateSettings } = useAuth();
  const [tab, setTab] = useState('dashboard');
  const [deptData, setDeptData] = useState([]);
  const [peakData, setPeakData] = useState(null);
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [machineForm, setMachineForm] = useState({
    machineName: '', department: 'Production', shift: 'Morning',
    energyUsage: '', powerRating: '', hoursOperated: '8', status: 'operational'
  });
  const [formMsg, setFormMsg] = useState('');
  const [settingsForm, setSettingsForm] = useState({ electricityRate: user?.electricityRate || 8.5, monthlyBudget: user?.monthlyBudget || 150000 });
 
  const fetchAll = useCallback(async () => {
    try {
      const [deptRes, peakRes, machRes] = await Promise.all([
        API.get('/industry/departments'),
        API.get('/industry/peak-load'),
        API.get('/industry/machines?limit=15'),
      ]);
      setDeptData(deptRes.data.breakdown || []);
      setPeakData(peakRes.data);
      setMachines(machRes.data.machines || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);
 
  useEffect(() => { fetchAll(); }, [fetchAll]);
 
  const logMachine = async e => {
    e.preventDefault(); setFormMsg('');
    try {
      await API.post('/industry/log', { ...machineForm, energyUsage: parseFloat(machineForm.energyUsage), powerRating: parseFloat(machineForm.powerRating), hoursOperated: parseFloat(machineForm.hoursOperated) });
      setFormMsg('✅ Machine data logged!');
      fetchAll();
    } catch { setFormMsg('❌ Failed to log'); }
  };
 
  const saveSettings = async e => {
    e.preventDefault();
    try { await updateSettings(settingsForm); setFormMsg('✅ Settings saved!'); } catch { setFormMsg('❌ Failed'); }
  };
 
  const downloadCSV = async () => {
    const res = await fetch('/api/reports/download-csv?type=industry', {
      headers: { Authorization: `Bearer ${localStorage.getItem('em_token')}` }
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'industry-report.csv'; a.click();
  };
 
  const totalEnergy = deptData.reduce((s, d) => s + d.totalEnergy, 0);
  const totalCost = deptData.reduce((s, d) => s + d.totalCost, 0);
  const totalCarbon = deptData.reduce((s, d) => s + d.totalCarbon, 0);
 
  const SustainRing = ({ score }) => {
    const r = 45, circ = 2 * Math.PI * r;
    const offset = circ - (score / 100) * circ;
    const color = score > 75 ? '#22c55e' : score > 50 ? '#eab308' : '#ef4444';
    return (
      <div className="sustain-ring">
        <svg viewBox="0 0 100 100" width={120} height={120}>
          <circle cx="50" cy="50" r={r} fill="none" stroke="var(--border)" strokeWidth="8" />
          <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="8"
            strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round" style={{ transition: 'stroke-dashoffset 1s ease' }} />
        </svg>
        <div className="sustain-value" style={{ color }}>
          {score?.toFixed(0)}
          <span className="sustain-label">Score</span>
        </div>
      </div>
    );
  };
 
  const pages = {
    dashboard: (
      <div className="animate-in industry-theme">
        <div className="stat-grid">
          {[
            { icon: '⚡', label: 'Total Energy (Month)', value: `${totalEnergy.toFixed(0)} kWh`, color: '#ff8c00', bg: 'rgba(255,140,0,0.1)' },
            { icon: '💰', label: 'Total Cost (Month)', value: `₹${totalCost.toFixed(0)}`, color: '#ffb347', bg: 'rgba(255,179,71,0.1)' },
            { icon: '🌿', label: 'Carbon Emissions', value: `${totalCarbon.toFixed(0)} kg`, color: '#34d399', bg: 'rgba(52,211,153,0.1)' },
            { icon: '🏭', label: 'Departments', value: deptData.length, color: '#60a5fa', bg: 'rgba(96,165,250,0.1)' },
          ].map((s, i) => (
            <div key={i} className="stat-card" style={{ '--accent-color': s.color }}>
              <div className="stat-icon" style={{ background: s.bg, color: s.color }}>{s.icon}</div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
 
        <div className="grid-2" style={{ marginBottom: 20 }}>
          <div className="chart-container">
            <div className="chart-header"><div className="chart-title">🏢 Department Energy Breakdown</div></div>
            <DepartmentBarChart data={deptData} />
          </div>
          <div className="chart-container">
            <div className="chart-header"><div className="chart-title">🔄 Shift-wise Usage</div></div>
            <ShiftPieChart data={peakData?.shiftData} />
          </div>
        </div>
 
        <div className="grid-2">
          <div className="card">
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 16 }}>🌿 Sustainability Overview</div>
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <SustainRing score={peakData?.sustainabilityScore || 72} />
              <div style={{ marginTop: 8, fontSize: 13, color: 'var(--text-muted)' }}>Sustainability Score</div>
            </div>
            {[
              { label: 'Total CO₂ Emissions', value: `${peakData?.totalCarbon?.toFixed(1) || 0} kg` },
              { label: 'Avg Machine Efficiency', value: `${peakData?.avgEfficiency?.toFixed(1) || 0}%` },
              { label: 'Carbon Factor', value: '0.82 kg/kWh (India Grid)' },
            ].map((r, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                <span style={{ color: 'var(--text-muted)' }}>{r.label}</span>
                <span style={{ fontWeight: 600, color: '#34d399' }}>{r.value}</span>
              </div>
            ))}
          </div>
          <div className="card">
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 16 }}>🔧 Log Machine Usage</div>
            {formMsg && <div className={`alert ${formMsg.startsWith('✅') ? 'alert-success' : 'alert-error'}`}>{formMsg}</div>}
            <form onSubmit={logMachine}>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Machine Name</label>
                  <select className="form-select" value={machineForm.machineName} onChange={e => setMachineForm(f => ({ ...f, machineName: e.target.value }))}>
                    <option value="">Select...</option>
                    {MACHINES_LIST.map(m => <option key={m}>{m}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <select className="form-select" value={machineForm.department} onChange={e => setMachineForm(f => ({ ...f, department: e.target.value }))}>
                    {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Energy Usage (kWh)</label>
                  <input type="number" step="0.1" className="form-input" placeholder="250" value={machineForm.energyUsage} onChange={e => setMachineForm(f => ({ ...f, energyUsage: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Hours Operated</label>
                  <input type="number" step="0.5" className="form-input" placeholder="8" value={machineForm.hoursOperated} onChange={e => setMachineForm(f => ({ ...f, hoursOperated: e.target.value }))} />
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Shift</label>
                  <select className="form-select" value={machineForm.shift} onChange={e => setMachineForm(f => ({ ...f, shift: e.target.value }))}>
                    {['Morning','Afternoon','Night','Full Day'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={machineForm.status} onChange={e => setMachineForm(f => ({ ...f, status: e.target.value }))}>
                    {['operational','maintenance','idle','offline'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', '--primary': 'var(--i-primary)', color: '#fff' }}>
                🔧 Log Machine Data
              </button>
            </form>
          </div>
        </div>
      </div>
    ),
 
    machines: (
      <div className="animate-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
          <div className="section-title">Machine Records</div>
          <button className="btn btn-outline btn-sm" onClick={downloadCSV}>📥 Export CSV</button>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr><th>Machine</th><th>Department</th><th>Shift</th><th>Energy (kWh)</th><th>Cost (₹)</th><th>CO₂ (kg)</th><th>Efficiency</th><th>Status</th></tr>
            </thead>
            <tbody>
              {machines.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No machine data yet</td></tr>
              ) : machines.map((m, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600 }}>{m.machineName}</td>
                  <td>{m.department}</td>
                  <td><span className="badge badge-info">{m.shift}</span></td>
                  <td style={{ fontWeight: 700, color: '#ff8c00' }}>{m.energyUsage}</td>
                  <td>₹{m.cost?.toFixed(0)}</td>
                  <td style={{ color: '#34d399' }}>{m.carbonEmission}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="progress-bar" style={{ width: 60, height: 5 }}>
                        <div className="progress-fill" style={{ width: `${m.efficiencyScore}%`, background: m.efficiencyScore > 80 ? '#22c55e' : '#eab308' }} />
                      </div>
                      <span style={{ fontSize: 12 }}>{m.efficiencyScore}%</span>
                    </div>
                  </td>
                  <td><span className={`badge ${m.status === 'operational' ? 'badge-success' : m.status === 'maintenance' ? 'badge-warning' : 'badge-danger'}`}>{m.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    ),
 
    departments: (
      <div className="animate-in">
        <div className="chart-container" style={{ marginBottom: 20 }}>
          <div className="chart-header"><div className="chart-title">Department Energy Comparison</div></div>
          <div style={{ height: 300 }}><DepartmentBarChart data={deptData} /></div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {deptData.map((dept, i) => {
            const pct = totalEnergy ? (dept.totalEnergy / totalEnergy * 100) : 0;
            return (
              <div key={i} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{dept._id}</div>
                  <span className="badge badge-info">{dept.machineCount} machines</span>
                </div>
                <div className="progress-bar" style={{ marginBottom: 10 }}>
                  <div className="progress-fill" style={{ width: `${pct}%`, background: 'var(--i-primary)' }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12 }}>
                  <div><div style={{ color: 'var(--text-muted)' }}>Energy</div><div style={{ fontWeight: 700, color: '#ff8c00' }}>{dept.totalEnergy?.toFixed(0)} kWh</div></div>
                  <div><div style={{ color: 'var(--text-muted)' }}>Cost</div><div style={{ fontWeight: 700 }}>₹{dept.totalCost?.toFixed(0)}</div></div>
                  <div><div style={{ color: 'var(--text-muted)' }}>Carbon</div><div style={{ fontWeight: 700, color: '#34d399' }}>{dept.totalCarbon?.toFixed(1)} kg</div></div>
                  <div><div style={{ color: 'var(--text-muted)' }}>Efficiency</div><div style={{ fontWeight: 700, color: dept.avgEfficiency > 80 ? '#22c55e' : '#eab308' }}>{dept.avgEfficiency?.toFixed(0)}%</div></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    ),
 
    peakload: (
      <div className="animate-in">
        <div className="grid-2">
          <div className="chart-container">
            <div className="chart-header"><div className="chart-title">Shift-wise Load Distribution</div></div>
            <ShiftPieChart data={peakData?.shiftData} />
          </div>
          <div className="card">
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 16 }}>⚡ Peak Load Analysis</div>
            {peakData?.shiftData?.map((s, i) => (
              <div key={i} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 14 }}>
                  <span style={{ fontWeight: 600 }}>{s._id} Shift</span>
                  <span style={{ color: '#ff8c00', fontWeight: 700 }}>{s.totalEnergy?.toFixed(0)} kWh</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Avg: {s.avgEnergy?.toFixed(1)} kWh · {s.count} logs</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
 
    carbon: (
      <div className="animate-in">
        <div className="grid-2">
          <div className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 20 }}>🌿 Sustainability Score</div>
            <SustainRing score={peakData?.sustainabilityScore || 72} />
            <div style={{ marginTop: 16, fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.7 }}>
              Score based on carbon emissions and machine efficiency.<br/>
              <span style={{ color: '#22c55e', fontWeight: 600 }}>Target: 80+</span> for green certification.
            </div>
          </div>
          <div className="card">
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 16 }}>🌍 Carbon Calculator</div>
            {[
              { label: 'Total CO₂ This Month', value: `${peakData?.totalCarbon?.toFixed(1) || 0} kg CO₂` },
              { label: 'Equivalent Trees Needed', value: `${Math.ceil((peakData?.totalCarbon || 0) / 21)} trees/year` },
              { label: 'Avg Machine Efficiency', value: `${peakData?.avgEfficiency?.toFixed(1) || 0}%` },
              { label: 'Carbon Intensity', value: '0.82 kg CO₂/kWh' },
              { label: 'Reduction Target (10%)', value: `${((peakData?.totalCarbon || 0) * 0.9).toFixed(1)} kg CO₂` },
            ].map((r, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '11px 0', borderBottom: '1px solid var(--border)', fontSize: 14 }}>
                <span style={{ color: 'var(--text-muted)' }}>{r.label}</span>
                <span style={{ fontWeight: 700, color: '#34d399' }}>{r.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
 
    reports: (
      <div className="animate-in">
        <div className="card">
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 20 }}>📊 Export Reports</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
            {[
              { icon: '🏭', title: 'Machine Report', sub: 'All machine energy logs', type: 'industry' },
              { icon: '📈', title: 'Energy Report', sub: 'Energy logs summary', type: 'energy' },
            ].map(r => (
              <div key={r.type} className="card" style={{ background: 'var(--bg-card2)', textAlign: 'center' }}>
                <div style={{ fontSize: 36, marginBottom: 12 }}>{r.icon}</div>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>{r.title}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>{r.sub}</div>
                <button className="btn btn-outline btn-sm" onClick={downloadCSV} style={{ width: '100%', justifyContent: 'center' }}>📥 Download CSV</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
 
    settings: (
      <div className="animate-in">
        <div style={{ maxWidth: 540 }}>
          <div className="card">
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 20 }}>⚙️ Industrial Settings</div>
            {formMsg && <div className={`alert ${formMsg.startsWith('✅') ? 'alert-success' : 'alert-error'}`}>{formMsg}</div>}
            <form onSubmit={saveSettings}>
              <div className="form-group">
                <label className="form-label">Electricity Rate (₹ per kWh)</label>
                <input type="number" step="0.1" className="form-input" value={settingsForm.electricityRate} onChange={e => setSettingsForm(f => ({ ...f, electricityRate: parseFloat(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Monthly Budget (₹)</label>
                <input type="number" step="1000" className="form-input" value={settingsForm.monthlyBudget} onChange={e => setSettingsForm(f => ({ ...f, monthlyBudget: parseFloat(e.target.value) }))} />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', '--primary': 'var(--i-primary)' }}>Save Settings</button>
            </form>
          </div>
          <div className="card" style={{ marginTop: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 16 }}>🏭 Company Info</div>
            {[
              { label: 'Company', value: user?.companyName || 'Not set' },
              { label: 'Industry', value: user?.industry || 'Not set' },
              { label: 'Account', value: user?.email },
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
 
    live: (
      <div className="animate-in">
        <div className="live-meter-card" style={{ '--primary': 'var(--i-primary)', '--glow': 'var(--i-glow)', maxWidth: 600 }}>
          <div style={{ textAlign: 'center', marginBottom: 16, fontSize: 13, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Industrial Live Monitor</div>
          <div className="meter-display">
            <div className="meter-value" style={{ color: 'var(--i-primary)' }}>—</div>
            <div className="meter-unit">kWh per reading</div>
            <div className="meter-status"><span className="pulse-dot" style={{ background: 'var(--i-primary)' }} />Monitoring active</div>
          </div>
          <div className="meter-grid" style={{ marginTop: 20 }}>
            {['Production Load', 'Peak Demand', 'Power Factor'].map((label, i) => (
              <div key={i} className="meter-stat">
                <div className="meter-stat-val" style={{ color: 'var(--i-primary)' }}>—</div>
                <div className="meter-stat-label">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  };
 
  const tabTitles = {
    dashboard: { title: `${user?.companyName || 'Industrial'} Dashboard 🏭`, subtitle: 'Energy overview and operations' },
    machines: { title: 'Machine Records', subtitle: 'All machine energy logs' },
    departments: { title: 'Department Analytics', subtitle: 'Energy by department' },
    peakload: { title: 'Peak Load Analysis', subtitle: 'Shift-wise energy distribution' },
    carbon: { title: 'Carbon & Sustainability', subtitle: 'Emissions tracking and sustainability score' },
    reports: { title: 'Reports & Export', subtitle: 'Download data and generate reports' },
    settings: { title: 'Settings', subtitle: 'Industrial account settings' },
    live: { title: 'Live Monitor', subtitle: 'Real-time industrial energy monitoring' },
  };
 
  return (
    <div className="app-layout industry-theme">
      <Sidebar activeTab={tab} setActiveTab={setTab} />
      <div className="main-content">
        <Topbar title={tabTitles[tab]?.title} subtitle={tabTitles[tab]?.subtitle} />
        <div className="page-content">
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><div className="loader-ring" style={{ borderTopColor: 'var(--i-primary)' }} /></div>
          ) : (pages[tab] || pages.dashboard)}
        </div>
      </div>
    </div>
  );
}
 