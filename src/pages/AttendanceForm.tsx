import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Calendar, MapPin, Clock, UserCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { dbService } from '../services/db';
import type { Meeting } from '../services/db';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/Modal';
import { getLocalDateString, parseLocalDateTime } from '../utils/date';

export const AttendanceForm: React.FC = () => {
  const { meetingId } = useParams<{ meetingId: string }>();
  const { showToast } = useToast();

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState<string | null>(null);

  // Form Fields
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [name, setName] = useState('');
  
  // States
  const [submitting, setSubmitting] = useState(false);
  const [marked, setMarked] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Load meeting on mount
  useEffect(() => {
    const fetchMeeting = async () => {
      if (!meetingId) {
        setErrorState("No Meeting ID provided.");
        setLoading(false);
        return;
      }

      try {
        const [meet, settings] = await Promise.all([
          dbService.getMeetingById(meetingId),
          dbService.getSettings()
        ]);
        if (!meet) {
          setErrorState("Meeting not found. Verify the QR link.");
          setLoading(false);
          return;
        }
        
        setMeeting(meet);
        
        // Assert validations early for UX feedback
        if (!meet.attendanceOpen) {
          setErrorState("Attendance has been closed by the administrator.");
        } else if (!settings.allowOutsideHours) {
          const now = new Date();
          const todayStr = getLocalDateString(now);
          const startTimeObj = parseLocalDateTime(meet.date, meet.startTime);
          const endTimeObj = parseLocalDateTime(meet.date, meet.endTime);

          if (now.getTime() < startTimeObj.getTime() || now.getTime() > endTimeObj.getTime()) {
            setErrorState(
              todayStr !== meet.date
                ? `Attendance session is restricted. Active hours: ${meet.startTime} to ${meet.endTime} on ${meet.date}.`
                : `Attendance session is restricted. Active hours: ${meet.startTime} to ${meet.endTime}.`
            );
          }
        }
      } catch (err: any) {
        setErrorState(err.message || "Failed to load meeting details.");
      } finally {
        setLoading(false);
      }
    };

    fetchMeeting();
  }, [meetingId]);

  const handleSubmitAttempt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!admissionNumber.trim()) {
      showToast("Please enter your Admission Number.", "warning");
      return;
    }
    if (!name.trim()) {
      showToast("Please enter your Full Name.", "warning");
      return;
    }
    
    // Trigger Confirmation Dialog
    setShowConfirmModal(true);
  };

  const handleConfirmedSubmit = async () => {
    if (!meetingId || !meeting) return;
    
    setShowConfirmModal(false);
    setSubmitting(true);

    try {
      // Gather browser / platform device info
      const ua = navigator.userAgent;
      let device = "Mobile / Browser";
      if (/android/i.test(ua)) device = "Android Device";
      else if (/iPad|iPhone|iPod/.test(ua)) device = "iOS Device";
      else if (/Windows/i.test(ua)) device = "Windows Desktop";
      else if (/Macintosh/i.test(ua)) device = "Mac Desktop";
      else if (/Linux/i.test(ua)) device = "Linux PC";
      
      const width = window.screen.width;
      const height = window.screen.height;
      const fullDeviceInfo = `${device} (${width}x${height})`;

      await dbService.markAttendance(
        meetingId, 
        admissionNumber.trim(), 
        name.trim(), 
        fullDeviceInfo
      );

      // Trigger high-fidelity success
      setMarked(true);
      showToast("Attendance logged successfully!", "success");
      
      // Confetti burst loaded lazily after success
      import('canvas-confetti')
        .then(({ default: confetti }) => {
          confetti({
            particleCount: 150,
            spread: 80,
            origin: { y: 0.6 },
            colors: ['#00FF88', '#00CC66', '#ffffff']
          });
        })
        .catch(() => {});

    } catch (err: any) {
      showToast(err.message || "Failed to mark attendance.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={containerStyle}>
        <div className="glass-panel" style={cardStyle}>
          <div style={spinnerStyle} />
          <p style={{ marginTop: '16px', color: 'var(--text-secondary)' }}>Loading meeting details...</p>
        </div>
      </div>
    );
  }

  // Error State Layout (Meeting not found, Closed, Or Outside hours)
  if (errorState && !marked) {
    return (
      <div style={containerStyle}>
        <div className="glass-panel" style={{ ...cardStyle, borderColor: 'rgba(255, 59, 48, 0.3)' }}>
          <div style={errorIconWrapper}>
            <AlertTriangle size={36} color="var(--error)" />
          </div>
          
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '16px 0 8px' }}>Attendance Restricted</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.5', marginBottom: '24px' }}>
            {errorState}
          </p>

          {meeting && (
            <div style={metaBoxStyle}>
              <div style={metaRowStyle}>
                <Calendar size={14} color="var(--text-muted)" />
                <span style={{ fontSize: '0.85rem' }}>Meeting: <strong>{meeting.meetingTitle}</strong></span>
              </div>
              <div style={metaRowStyle}>
                <Clock size={14} color="var(--text-muted)" />
                <span style={{ fontSize: '0.85rem' }}>Time bounds: {meeting.startTime} - {meeting.endTime} ({meeting.date})</span>
              </div>
            </div>
          )}
          
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '20px' }}>
            Please contact your init() association admin if you believe this is an error.
          </div>
        </div>
      </div>
    );
  }

  // Success State Layout
  if (marked) {
    return (
      <div style={containerStyle}>
        <div className="glass-panel glowing" style={{ ...cardStyle, borderColor: 'var(--primary)' }}>
          <div style={successIconWrapper}>
            <CheckCircle2 size={48} color="var(--primary)" />
          </div>
          
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, margin: '16px 0 8px' }}>Success!</h2>
          <p style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '1rem', marginBottom: '16px' }}>
            Attendance Marked Successfully.
          </p>

          <div style={{ ...metaBoxStyle, background: 'rgba(0,255,136,0.03)', borderColor: 'rgba(0,255,136,0.1)' }}>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Logged Profile:</p>
            <p style={{ fontSize: '1.05rem', fontWeight: 700 }}>{name}</p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{admissionNumber.toUpperCase()}</p>
            
            <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)', margin: '12px 0' }} />
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Meeting: <strong>{meeting?.meetingTitle}</strong>
            </p>
          </div>

          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '24px' }}>
            You can safely close this browser window.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      <div className="glass-panel glowing" style={cardStyle}>
        {/* Header Branding */}
        <div style={logoWrapperStyle}>
          <span style={logoTextStyle}>init<span className="text-neon">()</span></span>
          <span style={logoSubStyle}>Smart Attendance Marker</span>
        </div>

        {/* Meeting summary card */}
        <div style={meetingSummaryBox}>
          <h2 style={meetingTitleStyle}>{meeting?.meetingTitle}</h2>
          <p style={meetingDescStyle}>{meeting?.description}</p>
          
          <div style={detailsGridStyle}>
            <div style={detailItemStyle}>
              <Calendar size={14} color="var(--primary)" />
              <span>{meeting?.date}</span>
            </div>
            <div style={detailItemStyle}>
              <Clock size={14} color="var(--primary)" />
              <span>{meeting?.startTime} - {meeting?.endTime}</span>
            </div>
            <div style={detailItemStyle}>
              <MapPin size={14} color="var(--primary)" />
              <span>{meeting?.venue}</span>
            </div>
          </div>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmitAttempt} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="admNo">Admission Number</label>
            <input
              id="admNo"
              className="form-input"
              type="text"
              placeholder="e.g., CS22B1001"
              value={admissionNumber}
              onChange={(e) => setAdmissionNumber(e.target.value.toUpperCase())}
              disabled={submitting}
              autoComplete="off"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="fullName">Full Name</label>
            <input
              id="fullName"
              className="form-input"
              type="text"
              placeholder="Enter your exact official name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={submitting}
              autoComplete="off"
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', marginTop: '8px', padding: '14px' }}
            disabled={submitting}
          >
            <UserCheck size={18} />
            <span>{submitting ? 'Verifying Details...' : 'Mark Attendance'}</span>
          </button>
        </form>
      </div>

      {/* Confirmation Dialog Modal */}
      <Modal
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        title="Verify Your Details"
        size="sm"
      >
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '16px', fontSize: '0.95rem' }}>
            Please confirm your details are correct. Matching is case-sensitive for your records security.
          </p>
          
          <div style={confirmDataBox}>
            <div style={confirmRow}>
              <span style={confirmLabel}>Admission No:</span>
              <span style={confirmValue}>{admissionNumber.toUpperCase()}</span>
            </div>
            <div style={confirmRow}>
              <span style={confirmLabel}>Name:</span>
              <span style={confirmValue}>{name}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
            <button 
              className="btn btn-secondary" 
              onClick={() => setShowConfirmModal(false)}
              style={{ flex: 1 }}
            >
              Edit Details
            </button>
            <button 
              className="btn btn-primary" 
              onClick={handleConfirmedSubmit}
              style={{ flex: 2 }}
            >
              Yes, Confirm
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// Styling layouts for public form
const containerStyle: React.CSSProperties = {
  display: 'flex',
  minHeight: '100vh',
  width: '100vw',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: '#0B0B0B',
  backgroundImage: 'radial-gradient(circle at center, rgba(0, 255, 136, 0.05) 0%, rgba(0,0,0,0) 70%)',
  padding: '16px'
};

const cardStyle: React.CSSProperties = {
  width: '100%',
  maxWidth: '460px',
  background: 'rgba(23, 23, 23, 0.75)',
  padding: '36px 30px',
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
  marginBottom: '24px'
};

const logoTextStyle: React.CSSProperties = {
  fontSize: '2rem',
  fontWeight: 800,
  letterSpacing: '-0.02em',
  color: '#fff'
};

const logoSubStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  color: 'var(--text-secondary)',
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
  marginTop: '2px'
};

const meetingSummaryBox: React.CSSProperties = {
  background: 'rgba(255, 255, 255, 0.02)',
  border: '1px solid rgba(255, 255, 255, 0.05)',
  borderRadius: 'var(--radius-md)',
  padding: '20px',
  marginBottom: '24px'
};

const meetingTitleStyle: React.CSSProperties = {
  fontSize: '1.15rem',
  fontWeight: 700,
  color: '#fff',
  marginBottom: '6px'
};

const meetingDescStyle: React.CSSProperties = {
  fontSize: '0.85rem',
  color: 'var(--text-secondary)',
  marginBottom: '14px',
  lineHeight: 1.4
};

const detailsGridStyle: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '10px 18px',
  fontSize: '0.8rem',
  color: 'var(--text-secondary)'
};

const detailItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px'
};

const spinnerStyle: React.CSSProperties = {
  width: '32px',
  height: '32px',
  border: '3px solid rgba(0, 255, 136, 0.1)',
  borderTopColor: 'var(--primary)',
  borderRadius: '50%',
  animation: 'spin 1s linear infinite',
  margin: '0 auto'
};

const errorIconWrapper: React.CSSProperties = {
  width: '64px',
  height: '64px',
  borderRadius: '50%',
  background: 'rgba(255, 59, 48, 0.1)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  margin: '0 auto 10px'
};

const successIconWrapper: React.CSSProperties = {
  width: '80px',
  height: '80px',
  borderRadius: '50%',
  background: 'rgba(0, 255, 136, 0.1)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  margin: '0 auto 10px',
  animation: 'scaleIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
};

const metaBoxStyle: React.CSSProperties = {
  background: 'rgba(255, 255, 255, 0.03)',
  border: '1px solid rgba(255,255,255,0.05)',
  borderRadius: 'var(--radius-sm)',
  padding: '16px',
  width: '100%',
  textAlign: 'center'
};

const metaRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  margin: '6px 0',
  color: 'var(--text-secondary)'
};

const confirmDataBox: React.CSSProperties = {
  background: 'rgba(255, 255, 255, 0.03)',
  border: '1px solid rgba(255, 255, 255, 0.05)',
  borderRadius: 'var(--radius-sm)',
  padding: '16px',
  textAlign: 'left',
  display: 'flex',
  flexDirection: 'column',
  gap: '10px'
};

const confirmRow: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '2px'
};

const confirmLabel: React.CSSProperties = {
  fontSize: '0.75rem',
  color: 'var(--text-secondary)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em'
};

const confirmValue: React.CSSProperties = {
  fontSize: '1rem',
  fontWeight: 700,
  color: '#fff'
};

export default AttendanceForm;
