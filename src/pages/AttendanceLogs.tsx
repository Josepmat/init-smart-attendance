import React, { useState, useEffect } from 'react';
import { 
  ClipboardList, 
  Search, 
  Filter, 
  FileSpreadsheet, 
  Download, 
  ChevronDown, 
  ChevronUp, 
  RotateCcw,
  CheckCircle2
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { dbService } from '../services/db';
import type { Meeting, Attendance } from '../services/db';
import { useToast } from '../context/ToastContext';
import { getLocalDateString } from '../utils/date';

export const AttendanceLogs: React.FC = () => {
  const { showToast } = useToast();

  // Data States
  const [logs, setLogs] = useState<Attendance[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMeetingId, setSelectedMeetingId] = useState('all');
  const [sortBy, setSortBy] = useState<'timestamp' | 'name' | 'admissionNumber'>('timestamp');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Load rosters
  useEffect(() => {
    let isMounted = true;
    let unsub: (() => void) | undefined;
    const safetyTimer = setTimeout(() => {
      if (isMounted) setLoading(false);
    }, 6000);

    const fetchLogsAndMeetings = async () => {
      try {
        const meets = await dbService.getMeetings();
        if (isMounted) setMeetings(meets);
      } catch {
        if (isMounted) showToast("Failed to load meetings filter.", "error");
      }

      unsub = dbService.subscribeToAttendance(
        (records) => {
          if (!isMounted) return;
          setLogs(records);
          setLoading(false);
          clearTimeout(safetyTimer);
        },
        () => {
          if (!isMounted) return;
          showToast("Failed to load attendance records.", "error");
          setLoading(false);
          clearTimeout(safetyTimer);
        }
      );
    };

    fetchLogsAndMeetings();

    return () => {
      isMounted = false;
      clearTimeout(safetyTimer);
      if (unsub) unsub();
    };
  }, [showToast]);

  const handleSort = (field: 'timestamp' | 'name' | 'admissionNumber') => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedMeetingId('all');
    setSortBy('timestamp');
    setSortOrder('desc');
    showToast("Filters reset.", "info");
  };

  // Filter & Sort math
  const filteredLogs = logs.filter((log) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = 
      log.name.toLowerCase().includes(q) || 
      log.admissionNumber.toLowerCase().includes(q) ||
      log.meetingTitle.toLowerCase().includes(q);

    const matchesMeeting = selectedMeetingId === 'all' || log.meetingId === selectedMeetingId;

    return matchesSearch && matchesMeeting;
  }).sort((a, b) => {
    let comparison = 0;
    if (sortBy === 'timestamp') {
      comparison = new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
    } else {
      comparison = a[sortBy].localeCompare(b[sortBy]);
    }
    return sortOrder === 'desc' ? -comparison : comparison;
  });

  // ==========================================
  // DATA EXPORTS
  // ==========================================

  // 1. Export to CSV
  const handleExportCSV = () => {
    if (filteredLogs.length === 0) {
      showToast("No data to export.", "warning");
      return;
    }

    const headers = ['Meeting Title', 'Member Name', 'Admission Number', 'Date', 'Time', 'Device Info', 'Status'];
    const rows = filteredLogs.map(log => {
      const dateObj = new Date(log.timestamp);
      return [
        log.meetingTitle,
        log.name,
        log.admissionNumber,
        dateObj.toLocaleDateString(),
        dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        log.deviceInfo,
        log.status
      ];
    });

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${val.replace(/"/g, '""')}"`).join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `init_attendance_report_${getLocalDateString()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("CSV report exported!", "success");
  };

  // 2. Export to Excel (xlsx)
  const handleExportExcel = () => {
    if (filteredLogs.length === 0) {
      showToast("No data to export.", "warning");
      return;
    }

    const exportData = filteredLogs.map(log => {
      const d = new Date(log.timestamp);
      return {
        'Meeting Title': log.meetingTitle,
        'Member Name': log.name,
        'Admission Number': log.admissionNumber,
        'Date': d.toLocaleDateString(),
        'Time': d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        'Logged Device': log.deviceInfo,
        'Status': log.status.toUpperCase()
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Attendance Logs');
    
    // Auto-fit columns
    const maxLens = Object.keys(exportData[0]).map(key => {
      return Math.max(
        key.length,
        ...exportData.map(row => (row[key as keyof typeof row] || '').toString().length)
      ) + 2;
    });
    worksheet['!cols'] = maxLens.map(len => ({ wch: len }));

    XLSX.writeFile(workbook, `init_attendance_excel_${getLocalDateString()}.xlsx`);
    showToast("Excel spreadsheet exported!", "success");
  };

  // 3. Export to PDF (jsPDF + autoTable)
  const handleExportPDF = () => {
    if (filteredLogs.length === 0) {
      showToast("No data to export.", "warning");
      return;
    }

    const doc = new jsPDF();

    // Header title
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(11, 11, 11);
    doc.text("init() Department Association", 14, 20);
    
    doc.setFontSize(12);
    doc.setFont("Helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    doc.text(`Smart Attendance Logs Report - Created ${new Date().toLocaleDateString()}`, 14, 26);

    const tableHeaders = [['Meeting Title', 'Member Name', 'Admission No', 'Date', 'Time', 'Status']];
    const tableRows = filteredLogs.map(log => {
      const d = new Date(log.timestamp);
      return [
        log.meetingTitle,
        log.name,
        log.admissionNumber,
        d.toLocaleDateString(),
        d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        log.status.toUpperCase()
      ];
    });

    autoTable(doc, {
      head: tableHeaders,
      body: tableRows,
      startY: 32,
      theme: 'grid',
      headStyles: {
        fillColor: [11, 11, 11],
        textColor: [0, 255, 136],
        fontStyle: 'bold'
      },
      styles: {
        fontSize: 9,
        cellPadding: 3
      },
      alternateRowStyles: {
        fillColor: [248, 248, 248]
      }
    });

    doc.save(`init_attendance_pdf_${getLocalDateString()}.pdf`);
    showToast("PDF document exported!", "success");
  };

  const getSortIcon = (field: 'timestamp' | 'name' | 'admissionNumber') => {
    if (sortBy !== field) return <ChevronDown size={14} style={{ opacity: 0.3 }} />;
    return sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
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
      
      {/* Search and Filters Layout panel */}
      <div className="glass-panel p-24" style={filterPanelStyle}>
        
        {/* Filters Top Grid */}
        <div className="responsive-filter-row">
          {/* Search Box */}
          <div className="form-group" style={{ flex: 2, marginBottom: 0 }}>
            <label className="form-label">Search Logs</label>
            <div style={searchBoxWrapper}>
              <Search size={16} color="var(--text-muted)" />
              <input
                type="text"
                placeholder="Search member, admission number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={searchInputStyle}
              />
            </div>
          </div>

          {/* Filter by Meeting */}
          <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
            <label className="form-label">Filter by Meeting</label>
            <div style={selectBoxWrapper}>
              <Filter size={14} style={selectIconStyle} />
              <select
                className="form-input form-select"
                style={selectInputStyle}
                value={selectedMeetingId}
                onChange={(e) => setSelectedMeetingId(e.target.value)}
              >
                <option value="all">All Meetings</option>
                {meetings.map((m) => (
                  <option key={m.id} value={m.id}>{m.meetingTitle}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Clear Button */}
          <div style={clearBtnWrapper}>
            <button className="btn btn-secondary" onClick={resetFilters} style={{ height: '46px', width: '100%' }}>
              <RotateCcw size={16} />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div style={dividerStyle} />

        {/* Data Exports Row */}
        <div className="flex-between" style={{ flexWrap: 'wrap', gap: '12px' }}>
          <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Showing <strong>{filteredLogs.length}</strong> logs matching parameters.
          </span>
          
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button className="btn btn-outline" style={{ padding: '8px 14px', fontSize: '0.85rem' }} onClick={handleExportCSV}>
              <Download size={14} />
              <span>Export CSV</span>
            </button>
            <button className="btn btn-outline" style={{ padding: '8px 14px', fontSize: '0.85rem' }} onClick={handleExportExcel}>
              <FileSpreadsheet size={14} />
              <span>Export Excel</span>
            </button>
            <button className="btn btn-outline" style={{ padding: '8px 14px', fontSize: '0.85rem' }} onClick={handleExportPDF}>
              <ClipboardList size={14} />
              <span>Export PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Logs Table */}
      {filteredLogs.length > 0 ? (
        <div className="table-container glass-panel">
          <table className="glass-table">
            <thead>
              <tr>
                <th>Meeting</th>
                <th style={{ cursor: 'pointer' }} onClick={() => handleSort('name')}>
                  <div style={headerSortCell}>
                    <span>Member Name</span>
                    {getSortIcon('name')}
                  </div>
                </th>
                <th style={{ cursor: 'pointer' }} onClick={() => handleSort('admissionNumber')}>
                  <div style={headerSortCell}>
                    <span>Admission No</span>
                    {getSortIcon('admissionNumber')}
                  </div>
                </th>
                <th style={{ cursor: 'pointer' }} onClick={() => handleSort('timestamp')}>
                  <div style={headerSortCell}>
                    <span>Timestamp</span>
                    {getSortIcon('timestamp')}
                  </div>
                </th>
                <th>Device Info</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => {
                const dateObj = new Date(log.timestamp);
                return (
                  <tr key={log.id}>
                    <td style={{ fontWeight: 600 }}>{log.meetingTitle}</td>
                    <td style={{ fontWeight: 600 }}>{log.name}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--primary)', fontSize: '0.88rem' }}>
                      {log.admissionNumber}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span>{dateObj.toLocaleDateString()}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                          {dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={log.deviceInfo}>
                      {log.deviceInfo}
                    </td>
                    <td>
                      <span className="badge badge-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <CheckCircle2 size={10} />
                        <span>Present</span>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="glass-panel empty-state">
          <ClipboardList size={48} />
          <h3>No Records Found</h3>
          <p style={{ margin: '8px 0 16px', color: 'var(--text-secondary)' }}>
            No attendance entries match your search constraints or no records exist.
          </p>
        </div>
      )}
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

const filterPanelStyle: React.CSSProperties = {
  background: 'rgba(23, 23, 23, 0.45)',
  borderColor: 'var(--card-border)'
};

const searchBoxWrapper: React.CSSProperties = {
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  paddingLeft: '14px',
  background: 'rgba(255, 255, 255, 0.02)',
  border: '1px solid var(--card-border)',
  borderRadius: 'var(--radius-sm)'
};

const searchInputStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  outline: 'none',
  color: '#fff',
  padding: '11px 12px',
  fontSize: '0.92rem',
  width: '100%'
};

const selectBoxWrapper: React.CSSProperties = {
  position: 'relative',
  display: 'flex',
  alignItems: 'center'
};

const selectIconStyle: React.CSSProperties = {
  position: 'absolute',
  left: '14px',
  color: 'var(--text-muted)',
  pointerEvents: 'none'
};

const selectInputStyle: React.CSSProperties = {
  width: '100%',
  paddingLeft: '38px',
  background: 'rgba(255, 255, 255, 0.02)',
  borderRadius: 'var(--radius-sm)'
};

const clearBtnWrapper: React.CSSProperties = {
  flexShrink: 0,
  minWidth: '100px'
};

const dividerStyle: React.CSSProperties = {
  height: '1px',
  background: 'rgba(255, 255, 255, 0.06)',
  margin: '18px 0'
};

const headerSortCell: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px'
};

export default AttendanceLogs;
