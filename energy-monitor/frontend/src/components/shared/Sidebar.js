// src/components/shared/Sidebar.js
import React from 'react';
import { useAuth } from '../../context/AuthContext';

const householdNav = [
  { section: 'Overview', items: [
    { icon: '📊', label: 'Dashboard', key: 'dashboard' },
    { icon: '⚡', label: 'Live Meter', key: 'live' },
  ]},
  { section: 'Analytics', items: [
    { icon: '📈', label: 'Energy Charts', key: 'charts' },
    { icon: '🔌', label: 'Appliances', key: 'appliances' },
    { icon: '💰', label: 'Bill & Budget', key: 'bill' },
  ]},
  { section: 'Insights', items: [
    { icon: '💡', label: 'Recommendations', key: 'recommendations' },
    { icon: '📋', label: 'Logs & History', key: 'logs' },
    { icon: '⚙️', label: 'Settings', key: 'settings' },
  ]}
];

const industryNav = [
  { section: 'Overview', items: [
    { icon: '🏭', label: 'Dashboard', key: 'dashboard' },
    { icon: '⚡', label: 'Live Monitor', key: 'live' },
  ]},
  { section: 'Operations', items: [
    { icon: '🔧', label: 'Machines', key: 'machines' },
    { icon: '🏢', label: 'Departments', key: 'departments' },
    { icon: '📊', label: 'Peak Load', key: 'peakload' },
  ]},
  { section: 'Reports', items: [
    { icon: '🌿', label: 'Carbon & Sustainability', key: 'carbon' },
    { icon: '📋', label: 'Reports & Export', key: 'reports' },
    { icon: '⚙️', label: 'Settings', key: 'settings' },
  ]}
];

const adminNav = [
  { section: 'Administration', items: [
    { icon: '👑', label: 'Overview', key: 'dashboard' },
    { icon: '👥', label: 'Users', key: 'users' },
    { icon: '📊', label: 'Global Analytics', key: 'analytics' },
    { icon: '📋', label: 'Reports', key: 'reports' },
  ]}
];

export default function Sidebar({ activeTab, setActiveTab, unreadCount = 0 }) {
  const { user, logout, toggleDarkMode, darkMode } = useAuth();

  const navItems = user?.role === 'industry' ? industryNav : user?.role === 'admin' ? adminNav : householdNav;
  const themeClass = user?.role === 'industry' ? 'industry-theme' : user?.role === 'admin' ? 'admin-theme' : '';
  const primaryColor = user?.role === 'industry' ? 'var(--i-primary)' : user?.role === 'admin' ? 'var(--a-primary)' : 'var(--h-primary)';

  return (
    <aside className={`sidebar ${themeClass}`} style={{ '--primary': primaryColor }}>
      <div className="sidebar-logo">
        <div className="logo-icon" style={{ background: primaryColor }}>⚡</div>
        <div>
          <div className="logo-text">EnergyIQ</div>
          <div className="logo-sub">{user?.role === 'industry' ? 'Industrial Suite' : user?.role === 'admin' ? 'Admin Console' : 'Home Edition'}</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map(section => (
          <div key={section.section}>
            <div className="nav-section-label">{section.section}</div>
            {section.items.map(item => (
              <button
                key={item.key}
                className={`nav-item ${activeTab === item.key ? 'active' : ''}`}
                onClick={() => setActiveTab(item.key)}
                style={activeTab === item.key ? { '--primary': primaryColor } : {}}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
                {item.key === 'notifications' && unreadCount > 0 && (
                  <span className="nav-badge">{unreadCount}</span>
                )}
              </button>
            ))}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-card">
          <div className="user-avatar">{user?.username?.[0]?.toUpperCase()}</div>
          <div className="user-info">
            <div className="user-name">{user?.username}</div>
            <div className="user-role">{user?.role} {user?.companyName ? `· ${user.companyName}` : ''}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={toggleDarkMode} className="btn btn-outline btn-sm" style={{ flex: 1, justifyContent: 'center' }}>
            {darkMode ? '☀️ Light' : '🌙 Dark'}
          </button>
          <button onClick={logout} className="btn btn-danger btn-sm" style={{ flex: 1, justifyContent: 'center' }}>
            ↩ Logout
          </button>
        </div>
      </div>
    </aside>
  );
}
