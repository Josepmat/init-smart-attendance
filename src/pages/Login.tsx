import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, Key, Mail, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const Login: React.FC = () => {
  const { user, login, ensureAuthInitialized, isDemoMode } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    ensureAuthInitialized();
  }, [ensureAuthInitialized]);

  // Redirect if logged in
  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      showToast("Please enter both email and password.", "warning");
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      showToast("Logged in successfully!", "success");
      navigate('/', { replace: true });
    } catch (err: any) {
      showToast(err.message || "Authentication failed.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={containerStyle}>
      <div className="glass-panel glowing" style={cardStyle}>
        
        {/* Branding header */}
        <div style={logoWrapperStyle}>
          <span style={logoTextStyle}>init<span className="text-neon">()</span></span>
          <span style={logoSubStyle}>Smart Attendance System</span>
        </div>

        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '24px', textAlign: 'center' }}>
          Administrator Portal
        </h2>

        {/* Login form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          <div className="form-group">
            <label className="form-label" htmlFor="adminEmail">Email Address</label>
            <div style={inputContainerStyle}>
              <Mail size={16} style={inputIconStyle} />
              <input
                id="adminEmail"
                className="form-input"
                style={inputWithIconStyle}
                type="email"
                placeholder="admin@init.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                autoComplete="email"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="adminPassword">Password</label>
            <div style={inputContainerStyle}>
              <Key size={16} style={inputIconStyle} />
              <input
                id="adminPassword"
                className="form-input"
                style={inputWithIconStyle}
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                autoComplete="current-password"
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', marginTop: '10px', padding: '14px' }}
            disabled={submitting}
          >
            <LogIn size={18} />
            <span>{submitting ? 'Verifying Session...' : 'Sign In'}</span>
          </button>
        </form>

        {/* Demo Credentials Info Display */}
        {isDemoMode && (
          <div style={demoCredentialsBox} className="glass-panel">
            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
              <Info size={16} color="var(--primary)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary)', marginBottom: '4px' }}>
                  Demo Mode Credentials:
                </p>
                <p style={demoCredentialText}>Email: <code>admin@init.org</code></p>
                <p style={demoCredentialText}>Pass: <code>adminpassword123</code></p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Styling for Login Card
const containerStyle: React.CSSProperties = {
  display: 'flex',
  minHeight: '100vh',
  width: '100vw',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: '#0B0B0B',
  backgroundImage: 'radial-gradient(circle at center, rgba(0, 255, 136, 0.05) 0%, rgba(0,0,0,0) 75%)',
  padding: '16px'
};

const cardStyle: React.CSSProperties = {
  width: '100%',
  maxHeight: '100%',
  maxWidth: '420px',
  background: 'rgba(23, 23, 23, 0.75)',
  padding: '40px 30px',
  borderRadius: 'var(--radius-lg)',
  display: 'flex',
  flexDirection: 'column',
  textAlign: 'left'
};

const logoWrapperStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  textAlign: 'center',
  marginBottom: '28px'
};

const logoTextStyle: React.CSSProperties = {
  fontSize: '2.2rem',
  fontWeight: 800,
  letterSpacing: '-0.02em',
  color: '#fff'
};

const logoSubStyle: React.CSSProperties = {
  fontSize: '0.72rem',
  color: 'var(--text-secondary)',
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
  marginTop: '2px'
};

const inputContainerStyle: React.CSSProperties = {
  position: 'relative',
  display: 'flex',
  alignItems: 'center'
};

const inputIconStyle: React.CSSProperties = {
  position: 'absolute',
  left: '16px',
  color: 'var(--text-muted)'
};

const inputWithIconStyle: React.CSSProperties = {
  paddingLeft: '48px',
  width: '100%'
};

const demoCredentialsBox: React.CSSProperties = {
  marginTop: '28px',
  padding: '14px',
  background: 'rgba(0, 255, 136, 0.02)',
  borderColor: 'rgba(0, 255, 136, 0.1)',
  borderRadius: 'var(--radius-sm)'
};

const demoCredentialText: React.CSSProperties = {
  fontSize: '0.78rem',
  color: 'var(--text-secondary)',
  margin: '2px 0'
};
export default Login;
