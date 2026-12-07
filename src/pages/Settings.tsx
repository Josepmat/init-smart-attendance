import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, 
  Database, 
  ShieldCheck, 
  Trash2, 
  RefreshCw, 
  AlertTriangle
} from 'lucide-react';
import { isFirebaseConfigured } from '../services/firebase';
import { dbService } from '../services/db';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/Modal';

export const Settings: React.FC = () => {
  const { showToast } = useToast();

  // Modals
  const [showClearLogsModal, setShowClearLogsModal] = useState(false);
  const [showResetDbModal, setShowResetDbModal] = useState(false);
  
  // App states
  const [allowOutsideHours, setAllowOutsideHours] = useState(false);
  const [defaultSessionDuration, setDefaultSessionDuration] = useState('60'); // Minutes
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      const s = await dbService.getSettings();
      setAllowOutsideHours(s.allowOutsideHours);
      setDefaultSessionDuration(String(s.defaultSessionDuration));
    };
    loadSettings();
  }, []);

  const handleClearLogs = async () => {
    setClearing(true);
    try {
      await dbService.clearAttendanceLogs();
      showToast("All attendance logs cleared successfully.", "success");
      setShowClearLogsModal(false);
    } catch {
      showToast("Failed to clear logs.", "error");
    } finally {
      setClearing(false);
    }
  };

  const handleResetDatabase = () => {
    if (isFirebaseConfigured) {
      showToast("Seed reset is only available in Demo Sandbox mode.", "warning");
      setShowResetDbModal(false);
      return;
    }
    try {
      dbService.resetDemoDatabase();
      setShowResetDbModal(false);
      showToast("Database reset to initial demo seeds.", "success");
      setTimeout(() => window.location.reload(), 400);
    } catch {
      showToast("Reset database failed.", "error");
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await dbService.saveSettings({
        allowOutsideHours,
        defaultSessionDuration: Math.max(5, Math.min(300, Number(defaultSessionDuration) || 60))
      });
      showToast("Preferences saved successfully!", "success");
    } catch {
      showToast("Failed to save preferences.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      <div className="responsive-flex-row">
        
        {/* System Settings & Credentials Checker */}
        <div className="glass-panel p-24" style={{ flex: 1.5, display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={sectionHeader}>
            <ShieldCheck size={20} color="var(--primary)" />
            <h3 style={titleStyle}>System Environment</h3>
          </div>

          <div style={infoGrid}>
            <div style={infoRowStyle}>
              <span style={infoLabel}>Active Connection:</span>
              <span className="badge badge-primary">
                {isFirebaseConfigured ? 'Production (Firebase)' : 'Demo Sandbox'}
              </span>
            </div>
            <div style={infoRowStyle}>
              <span style={infoLabel}>Client Routing:</span>
              <span style={infoValueStyle}>React Router v6</span>
            </div>
            <div style={infoRowStyle}>
              <span style={infoLabel}>Styles Mode:</span>
              <span style={infoValueStyle}>Vanilla Glassmorphism CSS</span>
            </div>
            <div style={infoRowStyle}>
              <span style={infoLabel}>QR Engine:</span>
              <span style={infoValueStyle}>qrcode.react (Neon Canvas)</span>
            </div>
          </div>

          {/* Environmental parameters warning */}
          <div style={envBoxStyle} className="glass-panel">
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
              ℹ️ To switch from Demo Sandbox to production Firebase Firestore, configure your environmental VITE keys (e.g. <code>VITE_FIREBASE_API_KEY</code>, etc.) inside your <code>.env</code> file.
            </p>
          </div>
        </div>

        {/* Association Session Preferences Form */}
        <div className="glass-panel p-24" style={{ flex: 2 }}>
          <div style={sectionHeader}>
            <SettingsIcon size={20} color="var(--primary)" />
            <h3 style={titleStyle}>Session Parameters</h3>
          </div>

          <form onSubmit={handleSavePreferences} style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '16px' }}>
            
            <div className="form-group">
              <label className="form-label">Default Session Window (Minutes)</label>
              <input 
                type="number" 
                className="form-input" 
                value={defaultSessionDuration} 
                onChange={(e) => setDefaultSessionDuration(e.target.value)}
                min="5"
                max="300"
              />
            </div>

            <div style={checkboxWrapper}>
              <input 
                type="checkbox" 
                id="allowOutside" 
                checked={allowOutsideHours}
                onChange={(e) => setAllowOutsideHours(e.target.checked)}
                style={checkboxInput}
              />
              <label htmlFor="allowOutside" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                Bypass warning and allow attendance marks outside scheduled meeting times
              </label>
            </div>

            <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start', marginTop: '8px' }} disabled={saving}>
              {saving ? 'Saving...' : 'Save Session Rules'}
            </button>
          </form>
        </div>
      </div>

      {/* Database utilities section */}
      <div className="glass-panel p-24" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={sectionHeader}>
          <Database size={20} color="var(--error)" />
          <h3 style={titleStyle}>Developer Maintenance Tools</h3>
        </div>
        
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '-8px' }}>
          These actions delete data and should be executed with caution. Useful when cleaning logs or testing CSV imports.
        </p>

        <div style={buttonGroupStyle}>
          <button 
            className="btn btn-danger" 
            style={{ background: 'rgba(255, 59, 48, 0.05)' }} 
            onClick={() => setShowClearLogsModal(true)}
          >
            <Trash2 size={16} />
            <span>Clear Attendance Logs Only</span>
          </button>
          
          <button 
            className="btn btn-danger" 
            style={{ background: 'rgba(255, 59, 48, 0.05)' }} 
            onClick={() => setShowResetDbModal(true)}
          >
            <RefreshCw size={16} />
            <span>Reset Database to Seed Defaults</span>
          </button>
        </div>
      </div>

      {/* CLEAR LOGS WARNING MODAL */}
      <Modal isOpen={showClearLogsModal} onClose={() => setShowClearLogsModal(false)} title="Confirm Clear Logs" size="sm">
        <div style={{ textAlign: 'center' }}>
          <div style={warningIconWrapper}>
            <AlertTriangle size={32} color="var(--error)" />
          </div>
          <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff', margin: '14px 0 6px' }}>
            Delete all attendance records?
          </h4>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: '1.4', marginBottom: '20px' }}>
            This will permanently delete every attendance entry recorded in the database. Meetings and member accounts will not be affected.
          </p>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowClearLogsModal(false)}>
              Cancel
            </button>
            <button className="btn btn-danger" style={{ flex: 1 }} onClick={handleClearLogs} disabled={clearing}>
              {clearing ? 'Clearing...' : 'Clear Logs'}
            </button>
          </div>
        </div>
      </Modal>

      {/* RESET DATABASE WARNING MODAL */}
      <Modal isOpen={showResetDbModal} onClose={() => setShowResetDbModal(false)} title="Confirm Full Reset" size="sm">
        <div style={{ textAlign: 'center' }}>
          <div style={warningIconWrapper}>
            <AlertTriangle size={32} color="var(--error)" />
          </div>
          <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff', margin: '14px 0 6px' }}>
            Reset database state?
          </h4>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: '1.4', marginBottom: '20px' }}>
            This will reset members, meetings, and attendance to initial seed files, deleting any custom entries or imports you made during this session.
          </p>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowResetDbModal(false)}>
              Cancel
            </button>
            <button className="btn btn-danger" style={{ flex: 1 }} onClick={handleResetDatabase}>
              Full Reset
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// Styling
const sectionHeader: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  borderBottom: '1px solid rgba(255,255,255,0.05)',
  paddingBottom: '14px',
  marginBottom: '6px'
};

const titleStyle: React.CSSProperties = {
  fontSize: '1.1rem',
  fontWeight: 700,
  color: '#fff'
};

const infoGrid: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  margin: '10px 0'
};

const infoRowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  fontSize: '0.88rem',
  padding: '6px 0',
  borderBottom: '1px solid rgba(255,255,255,0.02)'
};

const infoLabel: React.CSSProperties = {
  color: 'var(--text-secondary)'
};

const infoValueStyle: React.CSSProperties = {
  fontWeight: 600,
  color: '#fff'
};

const envBoxStyle: React.CSSProperties = {
  background: 'rgba(255, 255, 255, 0.02)',
  borderColor: 'rgba(255,255,255,0.05)',
  padding: '12px 16px',
  borderRadius: '6px',
  marginTop: '10px'
};

const checkboxWrapper: React.CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: '10px',
  margin: '8px 0'
};

const checkboxInput: React.CSSProperties = {
  marginTop: '3px',
  accentColor: 'var(--primary)',
  cursor: 'pointer'
};

const buttonGroupStyle: React.CSSProperties = {
  display: 'flex',
  gap: '16px',
  flexWrap: 'wrap'
};

const warningIconWrapper: React.CSSProperties = {
  width: '56px',
  height: '56px',
  borderRadius: '50%',
  background: 'rgba(255, 59, 48, 0.1)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  margin: '0 auto'
};

export default Settings;
