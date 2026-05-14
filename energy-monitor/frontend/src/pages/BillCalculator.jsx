import React, { useState, useEffect } from 'react';
import { getStats, getBudgets, saveBudget } from '../utils/api';

export default function BillCalculator() {
  const [stats, setStats] = useState(null);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ budgetAmount: '', ratePerKwh: '0.12' });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const monthLabel = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dayOfMonth = now.getDate();

  const load = async () => {
    try {
      const [s, b] = await Promise.all([getStats(), getBudgets()]);
      setStats(s.data.data);
      setBudgets(b.data.data);
      const current = b.data.data.find(x => x.month === monthKey);
      if (current) setForm({ budgetAmount: current.budgetAmount, ratePerKwh: current.ratePerKwh });
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleSave = async () => {
    if (!form.budgetAmount) { alert('Enter a budget amount'); return; }
    setSaving(true);
    try {
      await saveBudget({ month: monthKey, budgetAmount: parseFloat(form.budgetAmount), ratePerKwh: parseFloat(form.ratePerKwh) });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      load();
    } catch (e) { alert('Failed to save budget'); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  const rate = parseFloat(form.ratePerKwh) || 0.12;
  const energyMonth = stats?.totalEnergyMonth || 0;
  const costMonth = energyMonth * rate;
  const projectedCost = (costMonth / dayOfMonth) * daysInMonth;
  const budget = parseFloat(form.budgetAmount) || null;
  const budgetPct = budget ? Math.min(100, (costMonth / budget) * 100) : 0;
  const barColor = budgetPct > 90 ? 'var(--danger)' : budgetPct > 70 ? 'var(--warning)' : 'var(--accent)';

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Bill Calculator</h2>
          <p>Electricity cost calculation & budget tracking</p>
        </div>
      </div>

      <div className="page-body">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
          {/* Cost Summary */}
          <div className="card">
            <div className="card-title">💰 Cost Summary — {monthLabel}</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
              {[
                { label: 'Energy Today', val: `${stats?.totalEnergyToday || 0} kWh`, sub: `$${stats?.estimatedCostToday || '0.00'}`, color: 'var(--info)' },
                { label: 'Energy This Week', val: `${stats?.totalEnergyWeek || 0} kWh`, sub: `$${((stats?.totalEnergyWeek || 0) * rate).toFixed(2)}`, color: 'var(--accent)' },
                { label: 'Energy This Month', val: `${energyMonth} kWh`, sub: `$${costMonth.toFixed(2)}`, color: 'var(--warning)' },
                { label: 'Projected Month End', val: `$${projectedCost.toFixed(2)}`, sub: `${((projectedCost / (daysInMonth)) * 30).toFixed(1)} kWh est.`, color: 'var(--success)' },
              ].map((item, i) => (
                <div key={i} style={{ background: 'var(--bg-elevated)', borderRadius: 8, padding: '14px 16px' }}>
                  <div style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text-muted)', marginBottom: 6 }}>{item.label}</div>
                  <div style={{ fontSize: 20, fontWeight: 700, fontFamily: 'var(--mono)', color: item.color }}>{item.val}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>{item.sub}</div>
                </div>
              ))}
            </div>

            {/* Bill breakdown */}
            <div style={{ background: 'var(--bg-base)', borderRadius: 8, padding: 16 }}>
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 12, color: 'var(--text-secondary)' }}>Estimated Bill Breakdown</div>
              {[
                { label: 'Energy Charges', val: costMonth.toFixed(2) },
                { label: 'Fixed Charges', val: '12.00' },
                { label: 'Taxes & Fees (8%)', val: (costMonth * 0.08).toFixed(2) },
              ].map((row, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: i < 2 ? '1px solid var(--border)' : 'none' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{row.label}</span>
                  <span style={{ fontFamily: 'var(--mono)', color: 'var(--text-primary)', fontWeight: 500 }}>${row.val}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0 0', marginTop: 4 }}>
                <span style={{ fontWeight: 600, fontSize: 14 }}>Total Estimated Bill</span>
                <span style={{ fontFamily: 'var(--mono)', fontWeight: 700, fontSize: 18, color: 'var(--accent)' }}>
                  ${(costMonth + 12 + costMonth * 0.08).toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Budget Settings */}
          <div className="card">
            <div className="card-title">🎯 Budget Settings</div>
            <div className="form-group">
              <label className="form-label">Monthly Budget ($)</label>
              <input className="form-input" type="number" value={form.budgetAmount} onChange={e => setForm({ ...form, budgetAmount: e.target.value })} placeholder="500" />
            </div>
            <div className="form-group">
              <label className="form-label">Rate per kWh ($)</label>
              <input className="form-input" type="number" step="0.01" value={form.ratePerKwh} onChange={e => setForm({ ...form, ratePerKwh: e.target.value })} placeholder="0.12" />
            </div>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving} style={{ width: '100%', justifyContent: 'center' }}>
              {saving ? '⏳ Saving…' : saved ? '✅ Saved!' : '💾 Save Budget'}
            </button>

            {budget && (
              <div style={{ marginTop: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Budget used</span>
                  <span style={{ fontFamily: 'var(--mono)', fontWeight: 600, color: barColor }}>{budgetPct.toFixed(1)}%</span>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 6, height: 10 }}>
                  <div style={{ height: 10, borderRadius: 6, background: barColor, width: `${budgetPct}%`, transition: 'width 0.5s' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 11, color: 'var(--text-muted)' }}>
                  <span>${costMonth.toFixed(2)} spent</span>
                  <span>${budget.toFixed(2)} budget</span>
                </div>
                {budgetPct > 90 && (
                  <div style={{ marginTop: 12, padding: '10px 12px', background: 'var(--danger-dim)', border: '1px solid rgba(255,77,109,0.3)', borderRadius: 8, fontSize: 12, color: 'var(--danger)' }}>
                    ⚠️ {budgetPct >= 100 ? 'Budget exceeded!' : 'Approaching budget limit. Reduce usage.'}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Budget History */}
        {budgets.length > 0 && (
          <div className="card">
            <div className="card-title">📊 Budget History</div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Budget ($)</th>
                    <th>Rate ($/kWh)</th>
                    <th>Last Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {budgets.map(b => (
                    <tr key={b._id}>
                      <td style={{ fontFamily: 'var(--mono)', color: 'var(--text-primary)' }}>{b.month}</td>
                      <td style={{ fontFamily: 'var(--mono)', color: 'var(--accent)' }}>${b.budgetAmount}</td>
                      <td style={{ fontFamily: 'var(--mono)', color: 'var(--info)' }}>${b.ratePerKwh}</td>
                      <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{new Date(b.updatedAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
