import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Calendar, 
  Users, 
  ClipboardList, 
  BarChart3, 
  Settings as SettingsIcon, 
  LogOut,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { logout, isDemoMode } = useAuth();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Meetings', path: '/meetings', icon: Calendar },
    { name: 'Members', path: '/members', icon: Users },
    { name: 'Attendance Logs', path: '/logs', icon: ClipboardList },
    { name: 'Analytics', path: '/analytics', icon: BarChart3 },
    { name: 'Settings', path: '/settings', icon: SettingsIcon },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div style={backdropStyle} onClick={onClose} />
      )}

      <aside className="admin-sidebar" style={sidebarStyle}>
        {/* Sidebar Header */}
        <div style={headerStyle}>
          <div style={logoContainerStyle}>
            <span style={logoTextStyle}>init<span className="text-neon">()</span></span>
            <span style={subtitleStyle}>Attendance System</span>
          </div>
          <button className="mobile-nav-btn" style={mobileCloseButtonStyle} onClick={onClose} aria-label="Close navigation">
            <X size={20} />
          </button>
        </div>

        {/* Navigation List */}
        <nav style={navStyle}>
          <ul style={ulStyle}>
            {navItems.map((item) => (
              <li key={item.name}>
                <NavLink
                  to={item.path}
                  onClick={onClose}
                  style={({ isActive }) => ({
                    ...linkStyle,
                    ...(isActive ? activeLinkStyle : {})
                  })}
                >
                  {({ isActive }) => (
                    <>
                      <item.icon 
                        size={18} 
                        style={{ 
                          transition: 'color 0.2s',
                          color: isActive ? 'var(--primary)' : 'var(--text-secondary)'
                        }} 
                      />
                      <span>{item.name}</span>
                      {isActive && <div style={activeIndicatorStyle} />}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Sidebar Footer */}
        <div style={footerStyle}>
          {isDemoMode && (
            <div style={demoBadgeStyle}>
              <div style={demoPulseDot} />
              <span>Demo Sandbox Mode</span>
            </div>
          )}
          <button style={logoutButtonStyle} onClick={() => logout()}>
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

// CSS-in-JS style rules matching index.css
const sidebarStyle: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  bottom: 0,
  left: 0,
  width: 'var(--sidebar-width)',
  background: 'rgba(23, 23, 23, 0.75)',
  backdropFilter: 'var(--glass-blur)',
  borderRight: '1px solid var(--card-border)',
  display: 'flex',
  flexDirection: 'column',
  zIndex: 100,
  transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
};

const backdropStyle: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
  background: 'rgba(0, 0, 0, 0.5)',
  backdropFilter: 'blur(4px)',
  zIndex: 99
};

const headerStyle: React.CSSProperties = {
  height: 'var(--header-height)',
  padding: '0 24px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  borderBottom: '1px solid rgba(255, 255, 255, 0.05)'
};

const logoContainerStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  flex: 1
};

const logoTextStyle: React.CSSProperties = {
  fontSize: '1.5rem',
  fontWeight: 800,
  letterSpacing: '-0.02em',
  color: '#fff'
};

const subtitleStyle: React.CSSProperties = {
  fontSize: '0.68rem',
  fontWeight: 500,
  color: 'var(--text-secondary)',
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
  marginTop: '-2px'
};

const mobileCloseButtonStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: 'var(--text-secondary)',
  cursor: 'pointer'
};

const navStyle: React.CSSProperties = {
  flex: 1,
  padding: '24px 16px',
  overflowY: 'auto'
};

const ulStyle: React.CSSProperties = {
  listStyle: 'none',
  display: 'flex',
  flexDirection: 'column',
  gap: '8px'
};

const linkStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  padding: '12px 16px',
  borderRadius: 'var(--radius-sm)',
  color: 'var(--text-secondary)',
  textDecoration: 'none',
  fontWeight: 500,
  fontSize: '0.95rem',
  position: 'relative',
  transition: 'all 0.25s ease'
};

const activeLinkStyle: React.CSSProperties = {
  color: '#fff',
  background: 'rgba(0, 255, 136, 0.06)',
  border: '1px solid rgba(0, 255, 136, 0.15)'
};

const activeIndicatorStyle: React.CSSProperties = {
  position: 'absolute',
  right: '12px',
  width: '6px',
  height: '6px',
  borderRadius: '50%',
  backgroundColor: 'var(--primary)',
  boxShadow: '0 0 8px var(--primary)'
};

const footerStyle: React.CSSProperties = {
  padding: '20px 16px',
  borderTop: '1px solid rgba(255, 255, 255, 0.05)',
  display: 'flex',
  flexDirection: 'column',
  gap: '12px'
};

const demoBadgeStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  padding: '8px 12px',
  borderRadius: '6px',
  background: 'rgba(0, 255, 136, 0.04)',
  border: '1px solid rgba(0, 255, 136, 0.1)',
  fontSize: '0.78rem',
  color: 'var(--primary)',
  fontWeight: 500
};

const demoPulseDot: React.CSSProperties = {
  width: '6px',
  height: '6px',
  borderRadius: '50%',
  backgroundColor: 'var(--primary)',
  boxShadow: '0 0 6px var(--primary)',
  animation: 'pulse 1.5s infinite'
};

const logoutButtonStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  width: '100%',
  padding: '12px 16px',
  borderRadius: 'var(--radius-sm)',
  background: 'rgba(255, 59, 48, 0.05)',
  border: '1px solid rgba(255, 59, 48, 0.15)',
  color: 'var(--error)',
  cursor: 'pointer',
  fontWeight: 600,
  fontSize: '0.95rem',
  transition: 'all 0.2s'
};
