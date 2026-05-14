import React, { useState, useEffect } from 'react';
import { getReadings, addReading, getDevices, exportReadingsCSV } from '../utils/api';

export default function Readings() {
  const [readings, setReadings] = useState([]);
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [filter, setFilter] = useState('');
  const [form, setForm] = useState({ deviceId: '', voltage: '', current: '', power: '', energyConsumed: '', powerFactor: '0.95', frequency: '50' });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [r, d] = await Promise.all([getReadings({ limit: 100 }), getDevices()]);
      setReadings(r.data.data);
      setDevices(d.data.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleDeviceSelect = (deviceId) => {
    const dev = devices.find(d => d.deviceId === deviceId);
    if (dev) {
      const power = Math.round(dev.ratedPower * (0.7 + Math.random() * 0.3));
      const voltage = (220 + Math.random() * 10 - 5).toFixed(1);
      const current = (power / voltage).toFixed(2);
      setForm(f => ({ ...f, deviceId, voltage, current, power: power.toString(), energyConsumed: (power * 0.5 / 1000).toFixed(3) }));
    } else {
      setForm(f => ({ ...f, deviceId }));
    }
  };

  const handleSubmit = async () => {
    const dev = devices.find(d => d.deviceId === form.deviceId);
    if (!dev) { alert('Select a valid device'); return; }
    if (!form.voltage || !form.power) { alert('Fill all required fields'); return; }
    setSaving(true);
    try {
      await addReading({
        ...form,
        deviceName: dev.name, location: dev.location,
        voltage: parseFloat(form.voltage), current: parseFloat(form.current),
        power: parseFloat(form.power), energyConsumed: parseFloat(form.energyConsumed),
        powerFactor: parseFloat(form.powerFactor), frequency: parseFloat(form.frequency)
      });
      setModal(false);
      setForm({ deviceId: '', voltage: '', current: '', power: '', energyConsumed: '', powerFactor: '0.95', frequency: '50' });
      load();
    } catch (e) { alert(e.response?.data?.message || 'Error saving reading'); }
    finally { setSaving(false); }
  };

  const handleExport = () => {
    exportReadingsCSV(filter ? { deviceId: filter } : {});
  };

  const filtered = filter
    ? readings.filter(r => r.deviceId === filter || r.deviceName.toLowerCase().includes(filter.toLowerCase()))
    : readings;

  const severityColor = (power) => {
    if (power > 8000) return 'var(--danger)';
    if (power > 5000) return 'var(--warning)';
    if (power > 2000) return 'var(--info)';
    return 'var(--success)';
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Energy Readings</h2>
          <p>{readings.length} recorded measurements</p>
        </div>
        <div className="header-actions">
          <select className="form-select" style={{ width: 180 }} value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">All Devices</option>
            {devices.map(d => <option key={d.deviceId} value={d.deviceId}>{d.name}</option>)}
          </select>
          <button className="btn btn-outline" onClick={handleExport} title="Export to CSV">
            📥 Export CSV
          </button>
          <button className="btn btn-primary" onClick={() => setModal(true)}>＋ Log Reading</button>
        </div>
      </div>

      <div className="page-body">
        <div className="card" style={{ padding: 0 }}>
          {filtered.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: 40 }}>📋</div>
              <p>No readings found. Load demo data or log a manual reading.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Device</th>
                    <th>Location</th>
                    <th>Voltage (V)</th>
                    <th>Current (A)</th>
                    <th>Power (W)</th>
                    <th>Energy (kWh)</th>
                    <th>PF</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r, i) => (
                    <tr key={i}>
                      <td style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--text-muted)' }}>
                        {new Date(r.timestamp).toLocaleString()}
                      </td>
                      <td>
                        <div style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{r.deviceName}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>{r.deviceId}</div>
                      </td>
                      <td>{r.location}</td>
                      <td style={{ fontFamily: 'var(--mono)', color: 'var(--info)' }}>{r.voltage}</td>
                      <td style={{ fontFamily: 'var(--mono)', color: 'var(--text-secondary)' }}>{r.current}</td>
                      <td>
                        <span style={{ fontFamily: 'var(--mono)', fontWeight: 600, color: severityColor(r.power) }}>
                          {r.power.toLocaleString()}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'var(--mono)', color: 'var(--accent)' }}>{r.energyConsumed}</td>
                      <td>
                        <span className={`badge ${r.powerFactor >= 0.95 ? 'badge-success' : r.powerFactor >= 0.85 ? 'badge-warning' : 'badge-danger'}`}>
                          {r.powerFactor}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Log Energy Reading</h3>
              <button className="btn-ghost" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Device *</label>
              <select className="form-select" value={form.deviceId} onChange={e => handleDeviceSelect(e.target.value)}>
                <option value="">Select device…</option>
                {devices.map(d => <option key={d.deviceId} value={d.deviceId}>{d.name} ({d.deviceId})</option>)}
              </select>
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Voltage (V) *</label>
                <input className="form-input" type="number" step="0.1" value={form.voltage} onChange={e => setForm({ ...form, voltage: e.target.value })} placeholder="220" />
              </div>
              <div className="form-group">
                <label className="form-label">Current (A)</label>
                <input className="form-input" type="number" step="0.01" value={form.current} onChange={e => setForm({ ...form, current: e.target.value })} placeholder="10.5" />
              </div>
              <div className="form-group">
                <label className="form-label">Power (W) *</label>
                <input className="form-input" type="number" value={form.power} onChange={e => setForm({ ...form, power: e.target.value })} placeholder="2300" />
              </div>
              <div className="form-group">
                <label className="form-label">Energy (kWh)</label>
                <input className="form-input" type="number" step="0.001" value={form.energyConsumed} onChange={e => setForm({ ...form, energyConsumed: e.target.value })} placeholder="1.15" />
              </div>
              <div className="form-group">
                <label className="form-label">Power Factor</label>
                <input className="form-input" type="number" step="0.01" min="0" max="1" value={form.powerFactor} onChange={e => setForm({ ...form, powerFactor: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Frequency (Hz)</label>
                <input className="form-input" type="number" value={form.frequency} onChange={e => setForm({ ...form, frequency: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
                {saving ? 'Saving…' : 'Log Reading'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
