import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  MapPin, 
  Clock, 
  Plus, 
  QrCode, 
  Trash2, 
  Edit2, 
  ExternalLink,
  Download,
  AlertTriangle,
  Copy
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { dbService } from '../services/db';
import type { Meeting } from '../services/db';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/Modal';
import { getLocalDateString } from '../utils/date';

export const Meetings: React.FC = () => {
  const { showToast } = useToast();
  
  // Data State
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Focus Items
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);

  // Form states (Add & Edit)
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [venue, setVenue] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');

  // Fetch real-time meetings
  useEffect(() => {
    const safetyTimer = setTimeout(() => setLoading(false), 6000);
    const unsub = dbService.subscribeToMeetings(
      (meets) => {
        setMeetings(meets);
        setLoading(false);
        clearTimeout(safetyTimer);
      },
      () => {
        setLoading(false);
        clearTimeout(safetyTimer);
        showToast("Failed to load meetings.", "error");
      }
    );
    return () => {
      clearTimeout(safetyTimer);
      unsub();
    };
  }, [showToast]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setVenue('');
    setDate('');
    setStartTime('');
    setEndTime('');
  };

  const handleOpenAdd = async () => {
    resetForm();
    const now = new Date();
    const settings = await dbService.getSettings();
    const end = new Date(now.getTime() + settings.defaultSessionDuration * 60000);
    const fmt = (d: Date) =>
      `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    setDate(getLocalDateString(now));
    setStartTime(fmt(now));
    setEndTime(fmt(end));
    setShowAddModal(true);
  };

  const handleOpenEdit = (meet: Meeting) => {
    setSelectedMeeting(meet);
    setTitle(meet.meetingTitle);
    setDescription(meet.description);
    setVenue(meet.venue);
    setDate(meet.date);
    setStartTime(meet.startTime);
    setEndTime(meet.endTime);
    setShowEditModal(true);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !venue.trim() || !date || !startTime || !endTime) {
      showToast("Please fill in all required fields.", "warning");
      return;
    }
    if (endTime <= startTime) {
      showToast("End time must be after start time.", "warning");
      return;
    }

    try {
      await dbService.createMeeting({
        meetingTitle: title.trim(),
        description: description.trim(),
        venue: venue.trim(),
        date,
        startTime,
        endTime
      });
      showToast("Meeting created successfully!", "success");
      setShowAddModal(false);
      resetForm();
    } catch (err: any) {
      showToast(err.message || "Failed to create meeting.", "error");
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMeeting?.id) return;
    if (!title.trim() || !venue.trim() || !date || !startTime || !endTime) {
      showToast("Please fill in all required fields.", "warning");
      return;
    }
    if (endTime <= startTime) {
      showToast("End time must be after start time.", "warning");
      return;
    }

    try {
      await dbService.updateMeeting(selectedMeeting.id, {
        meetingTitle: title.trim(),
        description: description.trim(),
        venue: venue.trim(),
        date,
        startTime,
        endTime
      });
      showToast("Meeting details updated!", "success");
      setShowEditModal(false);
      setSelectedMeeting(null);
    } catch (err: any) {
      showToast(err.message || "Failed to update meeting.", "error");
    }
  };

  const handleToggleStatus = async (meet: Meeting) => {
    if (!meet.id) return;
    const nextState = !meet.attendanceOpen;
    try {
      await dbService.toggleAttendanceOpen(meet.id, nextState);
      showToast(
        `Attendance for "${meet.meetingTitle}" has been ${nextState ? 'opened' : 'closed'}.`,
        nextState ? 'success' : 'info'
      );
    } catch {
      showToast("Failed to toggle status.", "error");
    }
  };

  const handleOpenDelete = (meet: Meeting) => {
    setSelectedMeeting(meet);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedMeeting?.id) return;
    try {
      await dbService.deleteMeeting(selectedMeeting.id);
      showToast("Meeting and logs deleted.", "success");
      setShowDeleteModal(false);
      setSelectedMeeting(null);
    } catch {
      showToast("Failed to delete meeting.", "error");
    }
  };

  const handleOpenQr = (meet: Meeting) => {
    setSelectedMeeting(meet);
    setShowQrModal(true);
  };

  const handleDownloadQr = () => {
    if (!selectedMeeting) return;
    const canvas = document.getElementById('meeting-qr-canvas') as HTMLCanvasElement | null;
    if (!canvas) {
      showToast("Failed to access QR code drawing.", "error");
      return;
    }

    // Export PNG
    const pngUrl = canvas.toDataURL('image/png');
    const downloadLink = document.createElement('a');
    downloadLink.href = pngUrl;
    downloadLink.download = `init_qr_${selectedMeeting.meetingTitle.replace(/\s+/g, '_')}.png`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    showToast("QR code downloaded!", "success");
  };

  // Construct attendance URL
  const getAttendanceUrl = (meetId: string) => {
    return `${window.location.origin}/attendance/${meetId}`;
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', height: '60vh', alignItems: 'center', justifyContent: 'center' }}>
        <div style={spinnerStyle} />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Header section with Create Button */}
      <div className="flex-between">
        <div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Schedule and configure association meetings and QR checkpoints.
          </p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenAdd}>
          <Plus size={18} />
          <span>New Meeting</span>
        </button>
      </div>

      {/* Meetings Cards list */}
      {meetings.length > 0 ? (
        <div style={gridStyle}>
          {meetings.map((meet) => {
            return (
              <div key={meet.id} className="glass-panel p-24" style={meetCardStyle}>
                
                {/* Header status toggle */}
                <div style={cardHeaderStyle}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                    ID: {meet.id?.substring(0, 8)}
                  </span>
                  
                  <div style={toggleContainer}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: meet.attendanceOpen ? 'var(--primary)' : 'var(--text-secondary)' }}>
                      {meet.attendanceOpen ? 'OPEN' : 'CLOSED'}
                    </span>
                    <label className="toggle-switch">
                      <input 
                        type="checkbox" 
                        checked={meet.attendanceOpen} 
                        onChange={() => handleToggleStatus(meet)}
                      />
                      <span className="toggle-slider" />
                    </label>
                  </div>
                </div>

                {/* Info titles */}
                <h3 style={meetTitleStyle}>{meet.meetingTitle}</h3>
                <p style={meetDescStyle}>{meet.description || 'No description provided.'}</p>
                
                {/* Details layout */}
                <div style={meetDetailsStyle}>
                  <div style={detailRow}>
                    <Calendar size={14} color="var(--primary)" />
                    <span>{meet.date}</span>
                  </div>
                  <div style={detailRow}>
                    <Clock size={14} color="var(--primary)" />
                    <span>{meet.startTime} - {meet.endTime}</span>
                  </div>
                  <div style={detailRow}>
                    <MapPin size={14} color="var(--primary)" />
                    <span>{meet.venue}</span>
                  </div>
                </div>

                <div style={dividerStyle} />

                {/* Action button bar */}
                <div style={actionsRow}>
                  <button 
                    className="btn btn-outline" 
                    style={{ padding: '8px 12px', fontSize: '0.85rem' }} 
                    onClick={() => handleOpenQr(meet)}
                    title="View QR Code"
                  >
                    <QrCode size={16} />
                    <span>QR Code</span>
                  </button>

                  <div style={{ display: 'flex', gap: '8px', marginLeft: 'auto' }}>
                    <button 
                      className="btn btn-secondary" 
                      style={{ padding: '8px' }} 
                      onClick={() => handleOpenEdit(meet)}
                      title="Edit Meeting"
                    >
                      <Edit2 size={15} />
                    </button>
                    <button 
                      className="btn btn-danger" 
                      style={{ padding: '8px', background: 'rgba(255,59,48,0.05)' }} 
                      onClick={() => handleOpenDelete(meet)}
                      title="Delete Meeting"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="glass-panel empty-state">
          <Calendar size={48} />
          <h3>No Meetings Scheduled</h3>
          <p style={{ margin: '8px 0 16px', color: 'var(--text-secondary)' }}>
            Start by creating a meeting to generate your first attendance QR check-in point.
          </p>
          <button className="btn btn-primary" onClick={handleOpenAdd}>
            <Plus size={18} />
            <span>Schedule Meeting</span>
          </button>
        </div>
      )}

      {/* CREATE MODAL */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Create New Meeting">
        <form onSubmit={handleAddSubmit} style={formStyle}>
          <div className="form-group">
            <label className="form-label">Meeting Title *</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="e.g., General Body Meeting #1"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description / Agenda</label>
            <textarea 
              className="form-input" 
              placeholder="Enter topics, discussion details, or instructions..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              style={{ resize: 'vertical', fontFamily: 'var(--font-sans)' }}
            />
          </div>

          <div style={formGrid}>
            <div className="form-group">
              <label className="form-label">Venue *</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="e.g., Seminar Hall 2"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Date *</label>
              <input 
                type="date" 
                className="form-input" 
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={formGrid}>
            <div className="form-group">
              <label className="form-label">Start Time *</label>
              <input 
                type="time" 
                className="form-input" 
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">End Time *</label>
              <input 
                type="time" 
                className="form-input" 
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={modalButtons}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Create Meeting
            </button>
          </div>
        </form>
      </Modal>

      {/* EDIT MODAL */}
      <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Edit Meeting Details">
        <form onSubmit={handleEditSubmit} style={formStyle}>
          <div className="form-group">
            <label className="form-label">Meeting Title *</label>
            <input 
              type="text" 
              className="form-input" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description / Agenda</label>
            <textarea 
              className="form-input" 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              style={{ resize: 'vertical', fontFamily: 'var(--font-sans)' }}
            />
          </div>

          <div style={formGrid}>
            <div className="form-group">
              <label className="form-label">Venue *</label>
              <input 
                type="text" 
                className="form-input" 
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Date *</label>
              <input 
                type="date" 
                className="form-input" 
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={formGrid}>
            <div className="form-group">
              <label className="form-label">Start Time *</label>
              <input 
                type="time" 
                className="form-input" 
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">End Time *</label>
              <input 
                type="time" 
                className="form-input" 
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={modalButtons}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      {/* QR CODE VIEWER MODAL */}
      <Modal isOpen={showQrModal} onClose={() => setShowQrModal(false)} title="Attendance Access Checkpoint">
        {selectedMeeting && (
          <div style={qrModalContainer}>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Point members to scan this QR code using their phones. It auto-updates and links to their attendance check-in page.
            </p>

            <div style={qrBoxWrapper} className="glass-panel">
              {/* Custom styled canvas draw */}
              <QRCodeCanvas 
                id="meeting-qr-canvas"
                value={getAttendanceUrl(selectedMeeting.id || '')} 
                size={220}
                bgColor="#171717"
                fgColor="#00FF88"
                level="Q"
                includeMargin={true}
              />
            </div>

            <div style={qrMetaInfo}>
              <p style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff' }}>{selectedMeeting.meetingTitle}</p>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '4px 0 12px' }}>
                Venue: <strong>{selectedMeeting.venue}</strong> | Date: <strong>{selectedMeeting.date}</strong>
              </p>
              
              <div style={urlLinkBox} className="glass-panel">
                <span style={urlLinkText}>{getAttendanceUrl(selectedMeeting.id || '')}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(getAttendanceUrl(selectedMeeting.id || ''));
                      showToast("Check-in URL copied to clipboard!", "success");
                    }}
                    style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                    title="Copy URL"
                  >
                    <Copy size={14} />
                  </button>
                  <a 
                    href={getAttendanceUrl(selectedMeeting.id || '')} 
                    target="_blank" 
                    rel="noreferrer"
                    style={{ color: 'var(--primary)', display: 'flex', alignItems: 'center' }}
                    title="Open in new tab"
                  >
                    <ExternalLink size={14} />
                  </a>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', width: '100%', marginTop: '20px' }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowQrModal(false)}>
                Close Window
              </button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleDownloadQr}>
                <Download size={16} />
                <span>Download PNG</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* DELETE WARNING MODAL */}
      <Modal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} title="Confirm Deletion" size="sm">
        <div style={{ textAlign: 'center' }}>
          <div style={warningIconWrapper}>
            <AlertTriangle size={32} color="var(--error)" />
          </div>
          <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff', margin: '14px 0 6px' }}>
            Delete meeting & attendance?
          </h4>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: '1.4', marginBottom: '20px' }}>
            This will permanently remove <strong>{selectedMeeting?.meetingTitle}</strong> and all recorded attendance logs associated with it. This action cannot be undone.
          </p>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowDeleteModal(false)}>
              Cancel
            </button>
            <button className="btn btn-danger" style={{ flex: 1 }} onClick={handleDeleteConfirm}>
              Permanently Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// CSS styles
const spinnerStyle: React.CSSProperties = {
  width: '40px',
  height: '40px',
  border: '3px solid rgba(0, 255, 136, 0.1)',
  borderTopColor: 'var(--primary)',
  borderRadius: '50%',
  animation: 'spin 1s linear infinite'
};

const gridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
  gap: '24px'
};

const meetCardStyle: React.CSSProperties = {
  background: 'rgba(23, 23, 23, 0.45)',
  borderColor: 'var(--card-border)',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between'
};

const cardHeaderStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: '14px'
};

const toggleContainer: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px'
};

const meetTitleStyle: React.CSSProperties = {
  fontSize: '1.15rem',
  fontWeight: 700,
  color: '#fff',
  marginBottom: '6px'
};

const meetDescStyle: React.CSSProperties = {
  fontSize: '0.85rem',
  color: 'var(--text-secondary)',
  marginBottom: '16px',
  lineHeight: 1.4,
  minHeight: '40px',
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
  textOverflow: 'ellipsis'
};

const meetDetailsStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
  fontSize: '0.82rem',
  color: 'var(--text-secondary)',
  marginBottom: '20px'
};

const detailRow: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px'
};

const dividerStyle: React.CSSProperties = {
  height: '1px',
  background: 'rgba(255,255,255,0.06)',
  margin: '0 0 16px'
};

const actionsRow: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  marginTop: 'auto'
};

const formStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '16px'
};

const formGrid: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '16px'
};

const modalButtons: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: '12px',
  marginTop: '10px'
};

const qrModalContainer: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  textAlign: 'center'
};

const qrBoxWrapper: React.CSSProperties = {
  background: '#171717',
  padding: '16px',
  borderRadius: 'var(--radius-md)',
  border: '1px solid rgba(0, 255, 136, 0.25)',
  boxShadow: '0 0 25px rgba(0, 255, 136, 0.1)',
  marginBottom: '20px'
};

const qrMetaInfo: React.CSSProperties = {
  width: '100%',
  marginBottom: '10px'
};

const urlLinkBox: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  background: 'rgba(255, 255, 255, 0.02)',
  padding: '10px 14px',
  borderRadius: 'var(--radius-sm)',
  border: '1px solid rgba(255, 255, 255, 0.05)'
};

const urlLinkText: React.CSSProperties = {
  fontSize: '0.78rem',
  color: 'var(--text-secondary)',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  maxWidth: '90%'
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

export default Meetings;
