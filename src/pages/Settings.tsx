import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, 
  Database, 
  ShieldCheck, 
  Trash2, 
  RefreshCw, 
  AlertTriangle,
  Mail,
  Send,
  Copy,
  CheckCircle2
} from 'lucide-react';
import { isFirebaseConfigured } from '../services/firebase';
import { dbService, DEFAULT_EMAIL_CONFIG } from '../services/db';
import type { EmailAlertConfig } from '../services/db';
import { sendTestAlertEmail, isEmailConfigComplete } from '../services/email';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/Modal';

export const Settings: React.FC = () => {
  const { showToast } = useToast();
  const { user } = useAuth();

  // Modals
  const [showClearLogsModal, setShowClearLogsModal] = useState(false);
  const [showResetDbModal, setShowResetDbModal] = useState(false);
  
  // App states
  const [allowOutsideHours, setAllowOutsideHours] = useState(false);
  const [defaultSessionDuration, setDefaultSessionDuration] = useState('60'); // Minutes
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);

  // EmailJS Alert Config
  const [emailConfig, setEmailConfig] = useState<EmailAlertConfig>(DEFAULT_EMAIL_CONFIG);
  const [savingEmail, setSavingEmail] = useState(false);
  const [testEmail, setTestEmail] = useState(user?.email || '');
  const [sendingTest, setSendingTest] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      const [s, eConfig] = await Promise.all([
        dbService.getSettings(),
        dbService.getEmailConfig()
      ]);
      setAllowOutsideHours(s.allowOutsideHours);
      setDefaultSessionDuration(String(s.defaultSessionDuration));
      setEmailConfig(eConfig);
    };
    loadSettings();
  }, []);

  useEffect(() => {
    if (user?.email && !testEmail) {
      setTestEmail(user.email);
    }
  }, [user, testEmail]);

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

  const handleSaveEmailConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEmail(true);
    try {
      await dbService.saveEmailConfig(emailConfig);
      showToast("Email alert configuration saved!", "success");
    } catch {
      showToast("Failed to save email configuration.", "error");
    } finally {
      setSavingEmail(false);
    }
  };

  const handleSendTestEmail = async () => {
    setSendingTest(true);
    try {
      await sendTestAlertEmail(emailConfig, testEmail, user?.displayName || 'Admin');
      showToast(`Test alert sent to ${testEmail}!`, "success");
    } catch (err: any) {
      showToast(err?.text || err?.message || "Failed to send test email.", "error");
    } finally {
      setSendingTest(false);
    }
  };

  const emailTemplateSample = `Hello {{to_name}},

You are invited to an upcoming init() Department Association meeting:

Meeting: {{meeting_title}}
Date: {{meeting_date}}
Time: {{meeting_time}}
Venue: {{meeting_venue}}

Agenda:
{{meeting_description}}

Attendance Check-in Link (active during meeting hours):
{{attendance_url}}

Regards,
{{from_name}}`;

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

      {/* Meeting Email Alerts Configuration (EmailJS) */}
      <div className="glass-panel p-24" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Mail size={20} color="var(--primary)" />
            <h3 style={titleStyle}>Meeting Email Alerts (EmailJS)</h3>
          </div>
          <span className={`badge ${emailConfig.enabled && isEmailConfigComplete(emailConfig) ? 'badge-success' : 'badge-warning'}`}>
            {emailConfig.enabled && isEmailConfigComplete(emailConfig) ? 'Configured & Ready' : 'Setup Required'}
          </span>
        </div>

        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '-6px', lineHeight: '1.5' }}>
          Automatically or manually send meeting reminder emails to all <strong>active members</strong> who have a registered email address in your database, using your free{' '}
          <a href="https://www.emailjs.com/" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)' }}>EmailJS</a> account.
        </p>

        <div className="responsive-flex-row">
          <form onSubmit={handleSaveEmailConfig} style={{ flex: 1.4, display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={checkboxWrapper}>
              <input
                type="checkbox"
                id="emailEnabled"
                checked={emailConfig.enabled}
                onChange={(e) => setEmailConfig(prev => ({ ...prev, enabled: e.target.checked }))}
                style={checkboxInput}
              />
              <label htmlFor="emailEnabled" style={{ fontSize: '0.9rem', color: '#fff', cursor: 'pointer', fontWeight: 500 }}>
                Enable EmailJS meeting alerts across the admin portal
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Service ID</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g., service_xxxxxxx"
                  value={emailConfig.serviceId}
                  onChange={(e) => setEmailConfig(prev => ({ ...prev, serviceId: e.target.value }))}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Template ID</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g., template_xxxxxxx"
                  value={emailConfig.templateId}
                  onChange={(e) => setEmailConfig(prev => ({ ...prev, templateId: e.target.value }))}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Public Key</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g., xxxxxxxxxxxxxxx"
                  value={emailConfig.publicKey}
                  onChange={(e) => setEmailConfig(prev => ({ ...prev, publicKey: e.target.value }))}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Sender Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="init() Department Association"
                  value={emailConfig.senderName}
                  onChange={(e) => setEmailConfig(prev => ({ ...prev, senderName: e.target.value }))}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', marginTop: '6px' }}>
              <button type="submit" className="btn btn-primary" disabled={savingEmail}>
                <CheckCircle2 size={16} />
                <span>{savingEmail ? 'Saving...' : 'Save Email Config'}</span>
              </button>
            </div>

            <div style={{ ...envBoxStyle, marginTop: '6px', display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              <input
                type="email"
                className="form-input"
                placeholder="Test recipient email..."
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                style={{ flex: 1, minWidth: '180px', padding: '10px 12px' }}
              />
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleSendTestEmail}
                disabled={sendingTest || !isEmailConfigComplete(emailConfig)}
              >
                <Send size={14} />
                <span>{sendingTest ? 'Sending...' : 'Send Test Email'}</span>
              </button>
            </div>
          </form>

          {/* EmailJS Template Quick Setup Guide */}
          <div className="glass-panel" style={{ flex: 1, padding: '18px', background: 'rgba(0, 255, 136, 0.02)', borderColor: 'rgba(0, 255, 136, 0.12)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--primary)' }}>EmailJS Template Setup</span>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                onClick={() => {
                  navigator.clipboard?.writeText(emailTemplateSample);
                  showToast("Sample template copied!", "success");
                }}
              >
                <Copy size={12} />
                <span>Copy Body</span>
              </button>
            </div>
            <ol style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', paddingLeft: '18px', lineHeight: '1.6', margin: 0 }}>
              <li>Connect your Gmail in EmailJS → <strong>Email Services</strong> and copy the <strong>Service ID</strong>.</li>
              <li>Create a template in <strong>Email Templates</strong> and set <strong>To Email</strong> to <code>{'{{to_email}}'}</code>.</li>
              <li>Set Subject to: <code>[init()] Meeting Alert: {'{{meeting_title}}'}</code></li>
              <li>Copy your <strong>Template ID</strong> and Account → <strong>Public Key</strong> here.</li>
            </ol>
            <pre style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', background: 'rgba(0,0,0,0.35)', padding: '10px', borderRadius: '6px', overflowX: 'auto', lineHeight: '1.45', marginTop: '4px' }}>
              {emailTemplateSample}
            </pre>
          </div>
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
