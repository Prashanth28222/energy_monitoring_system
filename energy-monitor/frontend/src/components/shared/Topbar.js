// src/components/shared/Topbar.js
import React, { useState, useEffect, useRef } from 'react';
import { useAuth, API } from '../../context/AuthContext';

export default function Topbar({ title, subtitle }) {
  const { user, toggleDarkMode, darkMode } = useAuth();
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const panelRef = useRef(null);

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    const handler = e => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const fetchNotifications = async () => {
    try {
      const { data } = await API.get('/reports/notifications');
      setNotifications(data.notifications || []);
      setUnread((data.notifications || []).filter(n => !n.read).length);
    } catch {}
  };

  const markAllRead = async () => {
    try {
      await API.put('/reports/notifications/read-all');
      setNotifications(n => n.map(x => ({ ...x, read: true })));
      setUnread(0);
    } catch {}
  };

  const timeAgo = (date) => {
    const diff = Date.now() - new Date(date);
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  };

  const priorityIcon = { high: '🔴', medium: '🟡', low: '🟢' };

  return (
    <div className="topbar">
      <div>
        <div className="topbar-title">{title}</div>
        {subtitle && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{subtitle}</div>}
      </div>

      <div className="topbar-actions">
        {/* Dark mode toggle */}
        <button className="icon-btn" onClick={toggleDarkMode} title="Toggle theme">
          {darkMode ? '☀️' : '🌙'}
        </button>

        {/* Notifications */}
        <div ref={panelRef} style={{ position: 'relative' }}>
          <button className="icon-btn" onClick={() => setNotifOpen(o => !o)}>
            🔔
            {unread > 0 && <span className="notif-dot" />}
          </button>

          {notifOpen && (
            <div className="notif-panel">
              <div className="notif-header">
                <span>🔔 Notifications {unread > 0 && <span className="badge badge-danger">{unread}</span>}</span>
                {unread > 0 && (
                  <button onClick={markAllRead} style={{ fontSize: 12, color: 'var(--h-primary)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
                    Mark all read
                  </button>
                )}
              </div>
              <div className="notif-list">
                {notifications.length === 0 ? (
                  <div className="empty-state" style={{ padding: 24 }}>
                    <div className="empty-state-icon">🔕</div>
                    <div className="empty-state-text">No notifications</div>
                  </div>
                ) : notifications.map(n => (
                  <div key={n._id} className={`notif-item ${!n.read ? 'unread' : ''}`}>
                    <span className="notif-dot-indicator" />
                    <div className="notif-content">
                      <div className="notif-title">{priorityIcon[n.priority]} {n.title}</div>
                      <div className="notif-message">{n.message}</div>
                      <div className="notif-time">{timeAgo(n.createdAt)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User avatar */}
        <div style={{
          width: 36, height: 36, borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--h-primary), #00a88a)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 700, fontSize: 15, color: '#0a0e1a', cursor: 'default'
        }}>
          {user?.username?.[0]?.toUpperCase()}
        </div>
      </div>
    </div>
  );
}
