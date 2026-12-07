import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  Users, 
  Calendar, 
  Clock, 
  UserCheck, 
  Percent, 
  ArrowRight, 
  Radio, 
  Volume2 
} from 'lucide-react';
import { dbService } from '../services/db';
import type { Member, Meeting, Attendance } from '../services/db';
import { useToast } from '../context/ToastContext';
import { getLocalDateString, parseLocalDate } from '../utils/date';

export const Dashboard: React.FC = () => {
  const { showToast } = useToast();
  
  // Data State
  const [members, setMembers] = useState<Member[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);

  // Notifications State for Dashboard Ticker
  const [notifications, setNotifications] = useState<{ id: string; text: string; time: string }[]>([]);
  const prevCountRef = useRef(0);

  // Fetch initial rosters
  useEffect(() => {
    const fetchMembers = async () => {
      try {
        const mems = await dbService.getMembers();
        setMembers(mems);
      } catch (err) {
        console.error(err);
        showToast("Failed to fetch member list.", "error");
      }
    };
    fetchMembers();
  }, [showToast]);

  // Real-time subscriptions for Meetings and Attendance
  useEffect(() => {
    let meetingsResolved = false;
    let attendanceResolved = false;

    const resolveLoading = () => {
      if (meetingsResolved && attendanceResolved) {
        setLoading(false);
      }
    };

    const safetyTimer = setTimeout(() => {
      setLoading(false);
    }, 6000);

    const unsubMeetings = dbService.subscribeToMeetings(
      (meets) => {
        setMeetings(meets);
        meetingsResolved = true;
        resolveLoading();
      },
      () => {
        meetingsResolved = true;
        resolveLoading();
        showToast("Unable to sync meetings in real time.", "error");
      }
    );

    const unsubAttendance = dbService.subscribeToAttendance(
      (records) => {
        if (prevCountRef.current > 0 && records.length > prevCountRef.current) {
          const newRecord = records[0];
          const newNotification = {
            id: Math.random().toString(),
            text: `📢 ${newRecord.name} (${newRecord.admissionNumber}) marked present for "${newRecord.meetingTitle}"`,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          };
          setNotifications(prev => [newNotification, ...prev.slice(0, 4)]);
        }

        prevCountRef.current = records.length;
        setAttendance(records);
        attendanceResolved = true;
        resolveLoading();
      },
      () => {
        attendanceResolved = true;
        resolveLoading();
        showToast("Unable to sync attendance logs in real time.", "error");
      }
    );

    return () => {
      clearTimeout(safetyTimer);
      unsubMeetings();
      unsubAttendance();
    };
  }, [showToast]);

  // Calculations
  const todayStr = getLocalDateString();
  
  // Active members
  const activeMembers = members.filter(m => m.status === 'active');
  const totalMembersCount = activeMembers.length;
  
  // Total meetings count
  const totalMeetingsCount = meetings.length;
  
  // Today's Meeting (prefer open meeting if multiple scheduled today)
  const todayMeeting =
    meetings.find(m => m.date === todayStr && m.attendanceOpen) ||
    meetings.find(m => m.date === todayStr);
  
  // Attendance Today (Count & %)
  const attendanceTodayCount = todayMeeting 
    ? attendance.filter(a => a.meetingId === todayMeeting.id).length 
    : 0;
  
  const attendanceTodayPercent = todayMeeting && totalMembersCount > 0
    ? Math.round((attendanceTodayCount / totalMembersCount) * 100) 
    : 0;

  // Monthly Attendance percentage
  const getMonthlyAttendancePercentage = () => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    // Meetings in this month
    const thisMonthMeetings = meetings.filter(m => {
      const meetDate = parseLocalDate(m.date);
      return meetDate.getMonth() === currentMonth && meetDate.getFullYear() === currentYear;
    });

    if (thisMonthMeetings.length === 0) return 0;

    let totalPercentages = 0;
    thisMonthMeetings.forEach(meet => {
      const presentCount = attendance.filter(a => a.meetingId === meet.id).length;
      const rate = totalMembersCount > 0 ? (presentCount / totalMembersCount) : 0;
      totalPercentages += rate;
    });

    return Math.round((totalPercentages / thisMonthMeetings.length) * 100);
  };

  const monthlyPercent = getMonthlyAttendancePercentage();

  // Latest 5 attendance records for Today's meeting (or overall if no meeting today)
  const displayAttendance = todayMeeting 
    ? attendance.filter(a => a.meetingId === todayMeeting.id).slice(0, 5)
    : attendance.slice(0, 5);

  if (loading) {
    return (
      <div style={{ display: 'flex', height: '60vh', alignItems: 'center', justifyContent: 'center' }}>
        <div style={spinnerStyle} />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Dynamic Dashboard Ticker Notifications */}
      {notifications.length > 0 && (
        <div className="glass-panel glowing" style={tickerContainerStyle}>
          <div style={tickerIconStyle}>
            <Volume2 size={16} color="var(--primary)" />
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary)' }}>LIVE SYNC:</span>
          </div>
          <div style={tickerListStyle}>
            <span style={tickerTextStyle}>{notifications[0].text}</span>
            <span style={tickerTimeStyle}>{notifications[0].time}</span>
          </div>
        </div>
      )}

      {/* Stats Cards Grid */}
      <div className="stat-card-grid">
        {/* Total Members */}
        <div className="glass-panel p-24" style={cardStyle}>
          <div style={cardHeaderStyle}>
            <span style={cardTitleStyle}>Total Members</span>
            <div style={{ ...iconWrapper, background: 'rgba(0, 255, 136, 0.1)' }}>
              <Users size={18} color="var(--primary)" />
            </div>
          </div>
          <div style={cardBodyStyle}>
            <span style={cardValueStyle}>{totalMembersCount}</span>
            <span style={cardLabelStyle}>Active in Association</span>
          </div>
        </div>

        {/* Total Meetings */}
        <div className="glass-panel p-24" style={cardStyle}>
          <div style={cardHeaderStyle}>
            <span style={cardTitleStyle}>Total Meetings</span>
            <div style={{ ...iconWrapper, background: 'rgba(0, 210, 255, 0.1)' }}>
              <Calendar size={18} color="#00D2FF" />
            </div>
          </div>
          <div style={cardBodyStyle}>
            <span style={cardValueStyle}>{totalMeetingsCount}</span>
            <span style={cardLabelStyle}>Hosted Sessions</span>
          </div>
        </div>

        {/* Today's Meeting Summary */}
        <div className="glass-panel p-24" style={cardStyle}>
          <div style={cardHeaderStyle}>
            <span style={cardTitleStyle}>Today's Meeting</span>
            <div style={{ ...iconWrapper, background: 'rgba(255, 204, 0, 0.1)' }}>
              <Clock size={18} color="var(--warning)" />
            </div>
          </div>
          <div style={cardBodyStyle}>
            <span style={{ ...cardValueStyle, fontSize: todayMeeting ? '1.2rem' : '1.8rem', fontWeight: 700 }}>
              {todayMeeting ? todayMeeting.meetingTitle : 'None Scheduled'}
            </span>
            <span style={cardLabelStyle}>
              {todayMeeting ? `${todayMeeting.startTime} - ${todayMeeting.endTime} | ${todayMeeting.venue}` : 'Check back later'}
            </span>
          </div>
        </div>

        {/* Attendance Today */}
        <div className="glass-panel p-24" style={cardStyle}>
          <div style={cardHeaderStyle}>
            <span style={cardTitleStyle}>Attendance Today</span>
            <div style={{ ...iconWrapper, background: 'rgba(52, 199, 89, 0.1)' }}>
              <UserCheck size={18} color="#34C759" />
            </div>
          </div>
          <div style={cardBodyStyle}>
            <span style={cardValueStyle}>
              {attendanceTodayCount}<span style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>/{totalMembersCount}</span>
            </span>
            <span style={cardLabelStyle}>
              {todayMeeting ? `${attendanceTodayPercent}% attendance rate` : 'No active session'}
            </span>
          </div>
        </div>

        {/* Monthly Attendance */}
        <div className="glass-panel p-24" style={cardStyle}>
          <div style={cardHeaderStyle}>
            <span style={cardTitleStyle}>Monthly Avg</span>
            <div style={{ ...iconWrapper, background: 'rgba(0, 255, 136, 0.1)' }}>
              <Percent size={18} color="var(--primary)" />
            </div>
          </div>
          <div style={cardBodyStyle}>
            <span style={cardValueStyle}>{monthlyPercent}%</span>
            <span style={cardLabelStyle}>Across all meetings</span>
          </div>
        </div>
      </div>

      {/* Main Sections Grid */}
      <div className="responsive-flex-row">
        
        {/* Left Side: Live Session Monitor */}
        <div className="glass-panel p-24" style={{ flex: 2, display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div className="animate-pulse-neon" style={livePulseStyle} />
              <h3 style={sectionTitleStyle}>Live Attendance Monitor</h3>
            </div>
            
            {todayMeeting ? (
              <span className={`badge ${todayMeeting.attendanceOpen ? 'badge-success' : 'badge-warning'}`}>
                {todayMeeting.attendanceOpen ? 'Session Open' : 'Session Closed'}
              </span>
            ) : (
              <span className="badge badge-danger" style={{ opacity: 0.6 }}>No Active Meeting</span>
            )}
          </div>

          {todayMeeting ? (
            <div style={liveContentWrapper}>
              <div style={liveRadialMetrics}>
                <div
                  style={{
                    ...radialCircleOuter,
                    background: `conic-gradient(var(--primary) ${Math.min(attendanceTodayPercent, 100)}%, rgba(255,255,255,0.05) 0deg)`
                  }}
                >
                  <div style={radialCircleInner}>
                    <span style={radialNumber}>{attendanceTodayCount}</span>
                    <span style={radialLabel}>Present</span>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'center' }}>
                  <p style={{ fontSize: '1.2rem', fontWeight: 700 }}>{attendanceTodayPercent}%</p>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Attendance Rate</p>
                </div>
              </div>

              {/* Live list of present members */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <p style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Recently Marked
                </p>

                {displayAttendance.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {displayAttendance.map((rec) => (
                      <div key={rec.id} style={liveRowItem} className="glass-panel">
                        <div style={liveRowHeader}>
                          <span style={liveRowName}>{rec.name}</span>
                          <span style={liveRowTime}>
                            {new Date(rec.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </span>
                        </div>
                        <div style={liveRowFooter}>
                          <span style={liveRowSub}>{rec.admissionNumber}</span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{rec.deviceInfo.split('(')[0]}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state" style={{ padding: '30px 10px', height: '100%', border: '1px dashed rgba(255,255,255,0.05)', borderRadius: 'var(--radius-sm)' }}>
                    <Radio size={24} style={{ opacity: 0.3, marginBottom: '8px' }} />
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Waiting for check-ins...</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="empty-state" style={{ height: '240px' }}>
              <Calendar size={36} color="var(--text-muted)" style={{ marginBottom: '12px' }} />
              <p style={{ fontWeight: 600 }}>No Meeting Held Today</p>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '4px 0 16px' }}>
                To take attendance, set up a meeting or open the portal session.
              </p>
              <Link to="/meetings" className="btn btn-primary">
                <span>Go to Meetings</span>
                <ArrowRight size={16} />
              </Link>
            </div>
          )}
        </div>

        {/* Right Side: Quick Links & Summary */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Quick Actions Panel */}
          <div className="glass-panel p-24" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={sectionTitleStyle}>Quick Controls</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <Link to="/meetings" style={quickLinkBtnStyle} className="glass-panel">
                <span>➕ Create Session</span>
                <ArrowRight size={14} color="var(--primary)" />
              </Link>
              <Link to="/members" style={quickLinkBtnStyle} className="glass-panel">
                <span>👥 Roster Import (CSV)</span>
                <ArrowRight size={14} color="var(--primary)" />
              </Link>
              <Link to="/logs" style={quickLinkBtnStyle} className="glass-panel">
                <span>📊 Export Attendance Sheets</span>
                <ArrowRight size={14} color="var(--primary)" />
              </Link>
            </div>
          </div>

          {/* System status details */}
          <div className="glass-panel p-24" style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
            <h3 style={sectionTitleStyle}>Session Overview</h3>
            <div style={infoRowStyle}>
              <span style={infoLabel}>Status:</span>
              <span style={infoVal} className="text-neon">ONLINE</span>
            </div>
            <div style={infoRowStyle}>
              <span style={infoLabel}>Roster Count:</span>
              <span style={infoVal}>{members.length} members</span>
            </div>
            <div style={infoRowStyle}>
              <span style={infoLabel}>Active Logs:</span>
              <span style={infoVal}>{attendance.length} records</span>
            </div>
            <div style={infoRowStyle}>
              <span style={infoLabel}>Mode:</span>
              <span style={infoVal}>Admin Console</span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

// Styling Object declarations
const cardStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  background: 'rgba(23, 23, 23, 0.45)',
  borderColor: 'var(--card-border)'
};

const cardHeaderStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center'
};

const cardTitleStyle: React.CSSProperties = {
  fontSize: '0.82rem',
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  color: 'var(--text-secondary)'
};

const iconWrapper: React.CSSProperties = {
  width: '32px',
  height: '32px',
  borderRadius: '8px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center'
};

const cardBodyStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '2px'
};

const cardValueStyle: React.CSSProperties = {
  fontSize: '1.8rem',
  fontWeight: 800,
  color: '#fff',
  letterSpacing: '-0.01em'
};

const cardLabelStyle: React.CSSProperties = {
  fontSize: '0.78rem',
  color: 'var(--text-secondary)'
};

const tickerContainerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  padding: '12px 20px',
  gap: '12px',
  background: 'rgba(0, 255, 136, 0.03)',
  borderColor: 'rgba(0, 255, 136, 0.15)',
  borderRadius: 'var(--radius-sm)',
  overflow: 'hidden'
};

const tickerIconStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  flexShrink: 0
};

const tickerListStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flex: 1,
  fontSize: '0.85rem'
};

const tickerTextStyle: React.CSSProperties = {
  color: '#fff',
  fontWeight: 500,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap'
};

const tickerTimeStyle: React.CSSProperties = {
  color: 'var(--text-muted)',
  fontSize: '0.75rem',
  fontFamily: 'var(--font-mono)'
};

const sectionTitleStyle: React.CSSProperties = {
  fontSize: '1.1rem',
  fontWeight: 700,
  color: '#fff'
};

const livePulseStyle: React.CSSProperties = {
  width: '8px',
  height: '8px',
  borderRadius: '50%',
  backgroundColor: 'var(--primary)'
};

const liveContentWrapper: React.CSSProperties = {
  display: 'flex',
  gap: '30px',
  flexWrap: 'wrap'
};

const liveRadialMetrics: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '16px',
  flexShrink: 0,
  padding: '10px'
};

const radialCircleOuter: React.CSSProperties = {
  width: '130px',
  height: '130px',
  borderRadius: '50%',
  background: 'conic-gradient(var(--primary) 70%, rgba(255,255,255,0.05) 0deg)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxShadow: '0 0 15px rgba(0, 255, 136, 0.15)'
};

const radialCircleInner: React.CSSProperties = {
  width: '110px',
  height: '110px',
  borderRadius: '50%',
  backgroundColor: '#171717',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center'
};

const radialNumber: React.CSSProperties = {
  fontSize: '2.2rem',
  fontWeight: 800,
  color: '#fff',
  lineHeight: 1
};

const radialLabel: React.CSSProperties = {
  fontSize: '0.72rem',
  color: 'var(--text-secondary)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  marginTop: '2px'
};

const liveRowItem: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  padding: '10px 14px',
  background: 'rgba(255,255,255,0.02)',
  borderColor: 'rgba(255,255,255,0.04)',
  borderRadius: 'var(--radius-sm)'
};

const liveRowHeader: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center'
};

const liveRowName: React.CSSProperties = {
  fontSize: '0.9rem',
  fontWeight: 600,
  color: '#fff'
};

const liveRowTime: React.CSSProperties = {
  fontSize: '0.75rem',
  color: 'var(--primary)',
  fontWeight: 500,
  fontFamily: 'var(--font-mono)'
};

const liveRowFooter: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginTop: '2px'
};

const liveRowSub: React.CSSProperties = {
  fontSize: '0.78rem',
  color: 'var(--text-secondary)',
  fontFamily: 'var(--font-mono)'
};

const quickLinkBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '12px 16px',
  background: 'rgba(255,255,255,0.02)',
  borderColor: 'rgba(255,255,255,0.05)',
  color: '#fff',
  textDecoration: 'none',
  fontSize: '0.9rem',
  fontWeight: 600,
  borderRadius: 'var(--radius-sm)',
  transition: 'transform 0.2s'
};

const infoRowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  fontSize: '0.85rem',
  padding: '6px 0',
  borderBottom: '1px solid rgba(255,255,255,0.03)'
};

const infoLabel: React.CSSProperties = {
  color: 'var(--text-secondary)'
};

const infoVal: React.CSSProperties = {
  fontWeight: 600,
  color: '#fff'
};

const spinnerStyle: React.CSSProperties = {
  width: '40px',
  height: '40px',
  border: '3px solid rgba(0, 255, 136, 0.1)',
  borderTopColor: 'var(--primary)',
  borderRadius: '50%',
  animation: 'spin 1s linear infinite'
};

export default Dashboard;
