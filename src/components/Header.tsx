import React from 'react';
import { Menu, User, Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface HeaderProps {
  onMenuToggle: () => void;
  title: string;
}

export const Header: React.FC<HeaderProps> = ({ onMenuToggle, title }) => {
  const { user, isDemoMode } = useAuth();
  const { showToast } = useToast();

  return (
    <header style={headerStyle}>
      <div style={leftSectionStyle}>
        <button className="mobile-nav-btn" style={toggleButtonStyle} onClick={onMenuToggle} aria-label="Open menu">
          <Menu size={22} />
        </button>
        <h1 style={titleStyle} className="text-gradient">{title}</h1>
      </div>

      <div style={rightSectionStyle}>
        {/* System status notification button */}
        <button
          style={iconButtonStyle}
          title="System Status"
          onClick={() =>
            showToast(
              isDemoMode
                ? 'Running in LocalStorage Demo Sandbox mode.'
                : 'Connected to live Firebase Cloud Firestore.',
              'info'
            )
          }
        >
          <Bell size={18} />
          <div style={badgeDot} />
        </button>

        {/* User Card */}
        {user && (
          <div style={profileStyle} className="glass-panel">
            <div style={avatarStyle}>
              <User size={16} color="var(--primary)" />
            </div>
            <div style={profileInfoStyle}>
              <span style={nameStyle}>{user.displayName}</span>
              <span style={roleStyle}>Faculty Admin</span>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

// Styling Rules
const headerStyle: React.CSSProperties = {
  height: 'var(--header-height)',
  padding: '0 30px',
  background: 'rgba(11, 11, 11, 0.4)',
  backdropFilter: 'var(--glass-blur)',
  borderBottom: '1px solid var(--card-border)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  position: 'sticky',
  top: 0,
  zIndex: 90
};

const leftSectionStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '16px'
};

const toggleButtonStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: 'var(--text-primary)',
  cursor: 'pointer',
  padding: '4px'
};

const titleStyle: React.CSSProperties = {
  fontSize: '1.25rem',
  fontWeight: 700,
  letterSpacing: '-0.01em'
};

const rightSectionStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '20px'
};

const iconButtonStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.03)',
  border: '1px solid var(--card-border)',
  borderRadius: '50%',
  width: '38px',
  height: '38px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'var(--text-secondary)',
  cursor: 'pointer',
  position: 'relative',
  transition: 'all 0.2s'
};

const badgeDot: React.CSSProperties = {
  position: 'absolute',
  top: '2px',
  right: '2px',
  width: '8px',
  height: '8px',
  borderRadius: '50%',
  backgroundColor: 'var(--primary)',
  boxShadow: '0 0 6px var(--primary)'
};

const profileStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  padding: '6px 12px 6px 6px',
  borderRadius: '30px',
  background: 'rgba(255,255,255,0.03)',
  border: '1px solid var(--card-border)'
};

const avatarStyle: React.CSSProperties = {
  width: '28px',
  height: '28px',
  borderRadius: '50%',
  background: 'rgba(0, 255, 136, 0.1)',
  border: '1px solid rgba(0, 255, 136, 0.2)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center'
};

const profileInfoStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  textAlign: 'left'
};

const nameStyle: React.CSSProperties = {
  fontSize: '0.82rem',
  fontWeight: 600,
  color: '#fff',
  lineHeight: 1.2
};

const roleStyle: React.CSSProperties = {
  fontSize: '0.65rem',
  color: 'var(--text-secondary)',
  fontWeight: 500,
  lineHeight: 1.1
};
