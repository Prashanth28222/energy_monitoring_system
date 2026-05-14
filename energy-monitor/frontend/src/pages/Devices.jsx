import React, { useState, useEffect } from 'react';
import { getDevices, addDevice, updateDevice, deleteDevice } from '../utils/api';

const DEVICE_ICONS = { HVAC: '❄️', Lighting: '💡', Industrial: '🏭', Office: '🖥️', Residential: '🏠' };

const emptyForm = { deviceId: '', name: '', location: '', type: 'Office', ratedPower: '', status: 'active' };

export default function Devices() {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await getDevices();
      setDevices(res.data.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setModal(true); };
  const openEdit = (d) => {
    setEditing(d.deviceId);
    setForm({ deviceId: d.deviceId, name: d.name, location: d.location, type: d.type, ratedPower: d.ratedPower, status: d.status });
    setModal(true);
  };

  const handleSubmit = async () => {
    if (!form.deviceId || !form.name || !form.location || !form.ratedPower) {
      alert('Please fill all required fields');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateDevice(editing, form);
      } else {
        await addDevice({ ...form, ratedPower: parseFloat(form.ratedPower) });
      }
      setModal(false);
      load();
    } catch (e) {
      alert(e.response?.data?.message || 'Error saving device');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this device?')) return;
    try { await deleteDevice(id); load(); } catch (e) { alert('Delete failed'); }
  };

  const statusBadge = (s) => {
    const map = { active: 'badge-success', inactive: 'badge-muted', maintenance: 'badge-warning' };
    return <span className={`badge ${map[s]}`}>{s}</span>;
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Devices</h2>
          <p>{devices.length} registered devices</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>＋ Add Device</button>
      </div>

      <div className="page-body">
        <div className="card" style={{ padding: 0 }}>
          {devices.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: 40 }}>⚡</div>
              <p>No devices registered yet. Add one or load demo data from the Dashboard.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Device</th>
                    <th>Location</th>
                    <th>Type</th>
                    <th>Rated Power</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {devices.map(d => (
                    <tr key={d.deviceId}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span className="device-type-icon">{DEVICE_ICONS[d.type] || '🔌'}</span>
                          <div>
                            <div style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{d.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>{d.deviceId}</div>
                          </div>
                        </div>
                      </td>
                      <td>{d.location}</td>
                      <td><span className="badge badge-info">{d.type}</span></td>
                      <td>
                        <span style={{ fontFamily: 'var(--mono)', color: 'var(--accent)' }}>{d.ratedPower}W</span>
                      </td>
                      <td>{statusBadge(d.status)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(d)}>✏️</button>
                          <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(d.deviceId)}>🗑️</button>
                        </div>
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
              <h3>{editing ? 'Edit Device' : 'Add New Device'}</h3>
              <button className="btn-ghost" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Device ID *</label>
                <input className="form-input" value={form.deviceId} onChange={e => setForm({ ...form, deviceId: e.target.value })} placeholder="D007" disabled={!!editing} />
              </div>
              <div className="form-group">
                <label className="form-label">Device Name *</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Main AC Unit" />
              </div>
              <div className="form-group">
                <label className="form-label">Location *</label>
                <input className="form-input" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="Floor 3" />
              </div>
              <div className="form-group">
                <label className="form-label">Type</label>
                <select className="form-select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                  {['HVAC', 'Lighting', 'Industrial', 'Office', 'Residential'].map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Rated Power (W) *</label>
                <input className="form-input" type="number" value={form.ratedPower} onChange={e => setForm({ ...form, ratedPower: e.target.value })} placeholder="2500" />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Update Device' : 'Add Device'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
