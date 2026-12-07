import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Award, 
  AlertCircle,
  Download,
  Calendar,
  Users,
  FileText
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { dbService } from '../services/db';
import type { Member, Meeting, Attendance } from '../services/db';
import { useToast } from '../context/ToastContext';
import { BarChart, LineChart, PieChart } from '../components/Charts';
import { parseLocalDate } from '../utils/date';

interface MemberRanking {
  name: string;
  admissionNumber: string;
  class: string;
  attended: number;
  totalMeetings: number;
  percentage: number;
}

export const Analytics: React.FC = () => {
  const { showToast } = useToast();

  // Rosters
  const [members, setMembers] = useState<Member[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [logs, setLogs] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);

  // Month select (default current month)
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  useEffect(() => {
    const loadData = async () => {
      try {
        const memList = await dbService.getMembers();
        setMembers(memList);

        const meetList = await dbService.getMeetings();
        setMeetings(meetList);

        const attendanceLogs = await dbService.getAttendanceLogs();
        setLogs(attendanceLogs);
      } catch {
        showToast("Failed to compile analytics.", "error");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [showToast]);

  const activeMembers = members.filter(m => m.status === 'active');
  const totalActive = activeMembers.length;

  // Filter meetings held in the selected month & year
  const monthlyMeetings = meetings.filter(meet => {
    const d = parseLocalDate(meet.date);
    return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
  });

  const totalMonthlyMeetings = monthlyMeetings.length;

  // Calculate stats for each member for the selected month
  const memberRankings: MemberRanking[] = activeMembers.map(member => {
    const attended = logs.filter(log => {
      const isForMember = log.admissionNumber.toUpperCase() === member.admissionNumber.toUpperCase();
      const isThisMonthMeeting = monthlyMeetings.some(m => m.id === log.meetingId);
      return isForMember && isThisMonthMeeting;
    }).length;

    const percentage = totalMonthlyMeetings > 0 
      ? Math.round((attended / totalMonthlyMeetings) * 100) 
      : 0;

    return {
      name: member.name,
      admissionNumber: member.admissionNumber,
      class: member.class,
      attended,
      totalMeetings: totalMonthlyMeetings,
      percentage
    };
  });

  // Sort rankings
  const topPerformers = [...memberRankings]
    .sort((a, b) => b.percentage - a.percentage || b.attended - a.attended)
    .slice(0, 10);

  const bottomPerformers = [...memberRankings]
    .filter(r => r.percentage < 50) // Under 50% attendance
    .sort((a, b) => a.percentage - b.percentage)
    .slice(0, 10);

  // 1. Data for Bar Chart: Attendance per meeting in the selected month
  const barChartData = monthlyMeetings.map(meet => {
    const presentCount = logs.filter(l => l.meetingId === meet.id).length;
    return {
      label: meet.meetingTitle.substring(0, 12),
      value: presentCount
    };
  });

  // 2. Data for Line Chart: Attendance rate (%) over the last 6 sessions
  const lineChartData = [...meetings]
    .slice(0, 6)
    .reverse()
    .map(meet => {
      const presentCount = logs.filter(l => l.meetingId === meet.id).length;
      const rate = totalActive > 0 ? Math.round((presentCount / totalActive) * 100) : 0;
      return {
        label: meet.meetingTitle.substring(0, 8),
        value: rate
      };
    });

  // 3. Data for Pie Chart: Average attendance ratios (Present vs Absent)
  const averageAttendanceCount = monthlyMeetings.length > 0 
    ? Math.round(monthlyMeetings.reduce((acc, meet) => {
        return acc + logs.filter(l => l.meetingId === meet.id).length;
      }, 0) / monthlyMeetings.length)
    : 0;

  const averageAbsentCount = Math.max(totalActive - averageAttendanceCount, 0);

  const pieChartData = [
    { label: 'Present Avg', value: averageAttendanceCount, color: 'var(--primary)' },
    { label: 'Absent Avg', value: averageAbsentCount, color: 'rgba(255, 255, 255, 0.05)' }
  ];

  // ==========================================
  // EXPORT SUMMARY REPORT
  // ==========================================
  const handleDownloadReport = () => {
    if (memberRankings.length === 0) {
      showToast("No rankings compiled yet.", "warning");
      return;
    }

    const doc = new jsPDF();
    
    // PDF branding
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(18);
    doc.text("init() Department Association", 14, 20);
    
    doc.setFontSize(12);
    doc.setFont("Helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    doc.text(`Monthly Performance Analysis Report - ${getMonthName(selectedMonth)} ${selectedYear}`, 14, 26);

    const headers = [['Student Name', 'Admission No', 'Class', 'Sessions Attended', 'Total Sessions', 'Attendance Rate']];
    const rows = memberRankings.map(r => [
      r.name,
      r.admissionNumber,
      r.class,
      r.attended,
      r.totalMeetings,
      `${r.percentage}%`
    ]);

    autoTable(doc, {
      head: headers,
      body: rows,
      startY: 32,
      theme: 'grid',
      headStyles: {
        fillColor: [11, 11, 11],
        textColor: [0, 255, 136]
      }
    });

    doc.save(`init_monthly_rankings_${getMonthName(selectedMonth)}_${selectedYear}.pdf`);
    showToast("Monthly performance report exported!", "success");
  };

  const getMonthName = (m: number) => {
    return new Date(2000, m, 1).toLocaleString('default', { month: 'long' });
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
      
      {/* Selector and export panel */}
      <div className="glass-panel p-24" style={filterPanelStyle}>
        <div className="flex-between" style={{ flexWrap: 'wrap', gap: '16px' }}>
          
          {/* Month Year Selectors */}
          <div style={{ display: 'flex', gap: '12px' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <select
                className="form-input form-select"
                style={{ height: '42px', minWidth: '150px' }}
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
              >
                {Array.from({ length: 12 }).map((_, i) => (
                  <option key={i} value={i}>{getMonthName(i)}</option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <select
                className="form-input form-select"
                style={{ height: '42px', minWidth: '100px' }}
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
              >
                {[2025, 2026, 2027].map((yr) => (
                  <option key={yr} value={yr}>{yr}</option>
                ))}
              </select>
            </div>
          </div>

          <button className="btn btn-primary" onClick={handleDownloadReport}>
            <Download size={16} />
            <span>Download Monthly Report</span>
          </button>
        </div>
      </div>

      {/* Monthly totals row */}
      <div className="grid-cols-3">
        <div className="glass-panel p-24" style={miniCardStyle}>
          <Calendar size={18} color="var(--primary)" />
          <div>
            <p style={cardLabel}>Meetings Held</p>
            <h3>{totalMonthlyMeetings} Sessions</h3>
          </div>
        </div>
        
        <div className="glass-panel p-24" style={miniCardStyle}>
          <Users size={18} color="var(--primary)" />
          <div>
            <p style={cardLabel}>Active Members</p>
            <h3>{totalActive} Students</h3>
          </div>
        </div>

        <div className="glass-panel p-24" style={miniCardStyle}>
          <TrendingUp size={18} color="var(--primary)" />
          <div>
            <p style={cardLabel}>Active Month</p>
            <h3>{getMonthName(selectedMonth)} {selectedYear}</h3>
          </div>
        </div>
      </div>

      {/* Visual Analytics Charts Grid */}
      <div className="responsive-flex-row">
        
        {/* Line Chart */}
        <div className="glass-panel p-24" style={{ flex: 1, minWidth: '300px' }}>
          <h4 style={chartTitleStyle}>Recent Attendance Trends (%)</h4>
          <p style={chartSubStyle}>Average session rate across last 6 meetings</p>
          <div style={{ marginTop: '20px' }}>
            <LineChart data={lineChartData} height={180} />
          </div>
        </div>

        {/* Bar Chart */}
        <div className="glass-panel p-24" style={{ flex: 1, minWidth: '300px' }}>
          <h4 style={chartTitleStyle}>Attendees Per Meeting</h4>
          <p style={chartSubStyle}>Compare session count for {getMonthName(selectedMonth)}</p>
          <div style={{ marginTop: '20px' }}>
            <BarChart data={barChartData} height={180} />
          </div>
        </div>

        {/* Pie Chart */}
        <div className="glass-panel p-24" style={{ flex: 0.8, minWidth: '240px' }}>
          <h4 style={chartTitleStyle}>Avg Presence Ratio</h4>
          <p style={chartSubStyle}>Average split based on active roster</p>
          <div style={{ marginTop: '10px' }}>
            <PieChart data={pieChartData} />
          </div>
        </div>
      </div>

      {/* Performance rankings grid */}
      <div className="responsive-flex-row">
        
        {/* Top 10 Attendance */}
        <div className="glass-panel p-24" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Award size={20} color="var(--primary)" />
            <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#fff' }}>Top 10 Attendance</h4>
          </div>

          {topPerformers.length > 0 && totalMonthlyMeetings > 0 ? (
            <div className="table-container" style={{ border: 'none' }}>
              <table className="glass-table" style={{ fontSize: '0.88rem' }}>
                <thead>
                  <tr>
                    <th style={{ padding: '8px 10px' }}>Name</th>
                    <th style={{ padding: '8px 10px' }}>Class</th>
                    <th style={{ padding: '8px 10px' }}>Attended</th>
                    <th style={{ padding: '8px 10px' }}>Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {topPerformers.map((rank, i) => (
                    <tr key={i}>
                      <td style={{ padding: '8px 10px', fontWeight: 600 }}>{rank.name}</td>
                      <td style={{ padding: '8px 10px' }}>{rank.class}</td>
                      <td style={{ padding: '8px 10px', fontFamily: 'var(--font-mono)' }}>{rank.attended}/{rank.totalMeetings}</td>
                      <td style={{ padding: '8px 10px', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--primary)' }}>
                        {rank.percentage}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '40px 10px' }}>
              <Award size={28} style={{ opacity: 0.3, marginBottom: '8px' }} />
              <span style={{ fontSize: '0.85rem' }}>No meeting sessions held this month.</span>
            </div>
          )}
        </div>

        {/* Lowest / Defaulters Attendance */}
        <div className="glass-panel p-24" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={20} color="var(--error)" />
            <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#fff' }}>Low Attendance (Under 50%)</h4>
          </div>

          {bottomPerformers.length > 0 && totalMonthlyMeetings > 0 ? (
            <div className="table-container" style={{ border: 'none' }}>
              <table className="glass-table" style={{ fontSize: '0.88rem' }}>
                <thead>
                  <tr>
                    <th style={{ padding: '8px 10px' }}>Name</th>
                    <th style={{ padding: '8px 10px' }}>Class</th>
                    <th style={{ padding: '8px 10px' }}>Attended</th>
                    <th style={{ padding: '8px 10px' }}>Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {bottomPerformers.map((rank, i) => (
                    <tr key={i}>
                      <td style={{ padding: '8px 10px', fontWeight: 600 }}>{rank.name}</td>
                      <td style={{ padding: '8px 10px' }}>{rank.class}</td>
                      <td style={{ padding: '8px 10px', fontFamily: 'var(--font-mono)' }}>{rank.attended}/{rank.totalMeetings}</td>
                      <td style={{ padding: '8px 10px', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--error)' }}>
                        {rank.percentage}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '40px 10px' }}>
              <FileText size={28} style={{ opacity: 0.3, marginBottom: '8px' }} />
              <span style={{ fontSize: '0.85rem' }}>
                {totalMonthlyMeetings > 0 ? 'All members have > 50% attendance!' : 'No meetings held this month.'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Styles
const spinnerStyle: React.CSSProperties = {
  width: '40px',
  height: '40px',
  border: '3px solid rgba(0, 255, 136, 0.1)',
  borderTopColor: 'var(--primary)',
  borderRadius: '50%',
  animation: 'spin 1s linear infinite'
};

const filterPanelStyle: React.CSSProperties = {
  background: 'rgba(23, 23, 23, 0.45)',
  borderColor: 'var(--card-border)'
};

const miniCardStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '16px',
  background: 'rgba(23, 23, 23, 0.45)'
};

const cardLabel: React.CSSProperties = {
  fontSize: '0.78rem',
  color: 'var(--text-secondary)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em'
};

const chartTitleStyle: React.CSSProperties = {
  fontSize: '1rem',
  fontWeight: 700,
  color: '#fff'
};

const chartSubStyle: React.CSSProperties = {
  fontSize: '0.78rem',
  color: 'var(--text-secondary)',
  marginTop: '2px'
};

export default Analytics;
