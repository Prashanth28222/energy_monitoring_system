// src/components/household/LiveMeter.js
import React, { useState, useEffect, useRef } from 'react';
import { useSocket } from '../../context/SocketContext';
import { API } from '../../context/AuthContext';

export default function LiveMeter({ onLog }) {
  const { liveReading, simulationActive, startSimulation, stopSimulation, isConnected } = useSocket();
  const [history, setHistory] = useState([]);
  const [totalToday, setTotalToday] = useState(0);
  const [logging, setLogging] = useState(false);
  const historyRef = useRef([]);

  // Fallback local simulation when socket not available
  const [localReading, setLocalReading] = useState(null);
  const [localActive, setLocalActive] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (liveReading) {
      const pt = { kWh: liveReading.kWh, time: new Date(liveReading.timestamp).toLocaleTimeString() };
      historyRef.current = [...historyRef.current.slice(-19), pt];
      setHistory([...historyRef.current]);
    }
  }, [liveReading]);

  const startLocal = () => {
    setLocalActive(true);
    intervalRef.current = setInterval(() => {
      const kWh = parseFloat((Math.random() * 5 + 0.5).toFixed(2));
      const watts = Math.floor(kWh * 1000 / 3);
      const reading = {
        kWh, watts,
        voltage: parseFloat((220 + (Math.random() * 20 - 10)).toFixed(1)),
        current: parseFloat((watts / 220).toFixed(2)),
        powerFactor: parseFloat((0.85 + Math.random() * 0.1).toFixed(2)),
        timestamp: new Date().toISOString()
      };
      setLocalReading(reading);
      setTotalToday(t => parseFloat((t + kWh * 0.05).toFixed(3)));
      const pt = { kWh, time: new Date().toLocaleTimeString() };
      historyRef.current = [...historyRef.current.slice(-19), pt];
      setHistory([...historyRef.current]);
    }, 2500);
  };

  const stopLocal = () => {
    setLocalActive(false);
    clearInterval(intervalRef.current);
    setLocalReading(null);
  };

  useEffect(() => () => clearInterval(intervalRef.current), []);

  const active = simulationActive || localActive;
  const reading = liveReading || localReading;

  const toggle = () => {
    if (active) {
      if (simulationActive) stopSimulation(); else stopLocal();
    } else {
      if (isConnected) startSimulation(); else startLocal();
    }
  };

  const logCurrent = async () => {
    if (!reading) return;
    setLogging(true);
    try {
      await API.post('/energy/log', { energyUsage: reading.kWh, source: 'simulated', notes: 'Live meter reading' });
      if (onLog) onLog();
    } catch {}
    setLogging(false);
  };

  // Spark line SVG
  const renderSparkline = () => {
    if (history.length < 2) return null;
    const vals = history.map(h => h.kWh);
    const min = Math.min(...vals), max = Math.max(...vals);
    const range = max - min || 1;
    const w = 280, h = 60;
    const pts = vals.map((v, i) => {
      const x = (i / (vals.length - 1)) * w;
      const y = h - ((v - min) / range) * (h - 8) - 4;
      return `${x},${y}`;
    }).join(' ');
    const area = `0,${h} ${pts} ${w},${h}`;

    return (
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 60 }}>
        <defs>
          <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--h-primary)" stopOpacity="0.3" />
            <stop offset="100%" stopColor="var(--h-primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={area} fill="url(#sparkGrad)" />
        <polyline points={pts} fill="none" stroke="var(--h-primary)" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  };

  return (
    <div className="live-meter-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>
            Live Energy Meter
          </div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)' }}>
            {isConnected ? '🟢 Socket connected' : '🟡 Local simulation'}
          </div>
        </div>
        <button onClick={toggle} className="btn btn-sm" style={{
          background: active ? 'rgba(239,68,68,0.2)' : 'rgba(0,212,170,0.2)',
          color: active ? '#ef4444' : 'var(--h-primary)',
          border: `1px solid ${active ? 'rgba(239,68,68,0.4)' : 'rgba(0,212,170,0.4)'}`,
        }}>
          {active ? '⏹ Stop' : '▶ Start'}
        </button>
      </div>

      <div className="meter-display">
        <div className="meter-value">
          {reading ? reading.kWh.toFixed(2) : '--.-—'}
        </div>
        <div className="meter-unit">kWh / reading</div>
        <div className="meter-status">
          {active && <span className="pulse-dot" />}
          {active ? 'Live monitoring active' : 'Click Start to begin'}
        </div>
      </div>

      {reading && (
        <div className="meter-grid">
          <div className="meter-stat">
            <div className="meter-stat-val">{reading.watts || '--'}</div>
            <div className="meter-stat-label">Watts</div>
          </div>
          <div className="meter-stat">
            <div className="meter-stat-val">{reading.voltage || '220'}V</div>
            <div className="meter-stat-label">Voltage</div>
          </div>
          <div className="meter-stat">
            <div className="meter-stat-val">{reading.powerFactor || '0.90'}</div>
            <div className="meter-stat-label">PF</div>
          </div>
        </div>
      )}

      {history.length > 1 && (
        <div style={{ marginTop: 16 }}>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
            Live Trend (last {history.length} readings)
          </div>
          {renderSparkline()}
        </div>
      )}

      <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
        <button onClick={logCurrent} className="btn btn-sm" disabled={!reading || logging}
          style={{ background: 'rgba(0,212,170,0.15)', color: 'var(--h-primary)', border: '1px solid rgba(0,212,170,0.3)', flex: 1, justifyContent: 'center' }}>
          {logging ? '⏳ Logging...' : '📝 Log Reading'}
        </button>
        <div style={{ flex: 1, background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: '8px 12px', border: '1px solid rgba(255,255,255,0.06)', textAlign: 'center' }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--h-primary)', fontFamily: 'var(--font-mono)' }}>{totalToday.toFixed(3)}</div>
          <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase' }}>kWh Session</div>
        </div>
      </div>
    </div>
  );
}
