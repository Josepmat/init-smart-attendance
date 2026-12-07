import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Users, 
  Plus, 
  Upload, 
  Search, 
  Trash2, 
  Edit2, 
  Check, 
  AlertCircle,
  FileSpreadsheet
} from 'lucide-react';
import Papa from 'papaparse';
import { dbService } from '../services/db';
import type { Member } from '../services/db';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/Modal';

export const Members: React.FC = () => {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Directory Data
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Focus Items
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);

  // Form states (Add/Edit)
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [name, setName] = useState('');
  const [className, setClassName] = useState('CS-A'); // Default
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  // CSV Import States
  const [csvPreview, setCsvPreview] = useState<Omit<Member, 'id'>[]>([]);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);

  // Fetch members directory on mount
  const fetchMembersList = useCallback(async () => {
    try {
      const list = await dbService.getMembers();
      setMembers(list);
    } catch {
      showToast("Failed to fetch members list.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchMembersList();
  }, [fetchMembersList]);

  const resetForm = () => {
    setAdmissionNumber('');
    setName('');
    setClassName('CS-A');
    setEmail('');
    setPhone('');
    setStatus('active');
  };

  const handleOpenAdd = () => {
    resetForm();
    setShowAddModal(true);
  };

  const handleOpenEdit = (m: Member) => {
    setSelectedMember(m);
    setAdmissionNumber(m.admissionNumber);
    setName(m.name);
    setClassName(m.class);
    setEmail(m.email);
    setPhone(m.phone);
    setStatus(m.status);
    setShowEditModal(true);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!admissionNumber.trim() || !name.trim() || !className.trim()) {
      showToast("Please fill in required fields.", "warning");
      return;
    }

    try {
      await dbService.addMember({
        admissionNumber: admissionNumber.trim().toUpperCase(),
        name: name.trim(),
        class: className.trim(),
        email: email.trim(),
        phone: phone.trim(),
        status
      });
      showToast("Member added successfully!", "success");
      setShowAddModal(false);
      resetForm();
      fetchMembersList();
    } catch (err: any) {
      showToast(err.message || "Failed to add member.", "error");
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember?.id) return;
    if (!admissionNumber.trim() || !name.trim() || !className.trim()) {
      showToast("Please fill in required fields.", "warning");
      return;
    }

    try {
      await dbService.updateMember(selectedMember.id, {
        admissionNumber: admissionNumber.trim().toUpperCase(),
        name: name.trim(),
        class: className.trim(),
        email: email.trim(),
        phone: phone.trim(),
        status
      });
      showToast("Member updated successfully!", "success");
      setShowEditModal(false);
      setSelectedMember(null);
      fetchMembersList();
    } catch (err: any) {
      showToast(err.message || "Failed to update member.", "error");
    }
  };

  const handleOpenDelete = (m: Member) => {
    setSelectedMember(m);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedMember?.id) return;
    try {
      await dbService.deleteMember(selectedMember.id);
      showToast("Member deleted from roster.", "success");
      setShowDeleteModal(false);
      setSelectedMember(null);
      fetchMembersList();
    } catch {
      showToast("Failed to delete member.", "error");
    }
  };

  // CSV Parsing
  const handleCsvSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const parsed: Omit<Member, 'id'>[] = [];
        const errors: string[] = [];

        results.data.forEach((row: any, index) => {
          // Normalize headers
          const admNo = row.admissionNumber || row.admissionNo || row.AdmissionNumber || row.AdmissionNo || row.id || row.ID || "";
          const memberName = row.name || row.Name || row.fullName || row.FullName || "";
          const cls = row.class || row.Class || row.branch || row.Branch || "CS-A";
          const mail = row.email || row.Email || row.mail || "";
          const ph = row.phone || row.Phone || row.mobile || "";
          const stat = (row.status || row.Status || "active").toLowerCase() === 'inactive' ? 'inactive' : 'active';

          if (!admNo.toString().trim()) {
            errors.push(`Row ${index + 1}: Missing Admission Number`);
            return;
          }
          if (!memberName.toString().trim()) {
            errors.push(`Row ${index + 1}: Missing Name`);
            return;
          }

          parsed.push({
            admissionNumber: admNo.toString().trim().toUpperCase(),
            name: memberName.toString().trim(),
            class: cls.toString().trim(),
            email: mail.toString().trim(),
            phone: ph.toString().trim(),
            status: stat as 'active' | 'inactive'
          });
        });

        setCsvPreview(parsed);
        setCsvErrors(errors);
        setShowImportModal(true);
      },
      error: () => {
        showToast("Error parsing CSV file.", "error");
      }
    });
  };

  const handleUploadCsv = async () => {
    if (csvPreview.length === 0) return;
    setImporting(true);
    try {
      const result = await dbService.importMembersFromCSV(csvPreview);
      showToast(`Roster update complete: added ${result.added} new members, skipped ${result.skipped} duplicates.`, "success");
      setShowImportModal(false);
      setCsvPreview([]);
      setCsvErrors([]);
      fetchMembersList();
    } catch {
      showToast("CSV import failed.", "error");
    } finally {
      setImporting(false);
    }
  };

  const handleTriggerFileInput = () => {
    fileInputRef.current?.click();
  };

  // Filters search query
  const filteredMembers = members.filter((m) => {
    const q = searchQuery.toLowerCase();
    return (
      m.name.toLowerCase().includes(q) ||
      m.admissionNumber.toLowerCase().includes(q) ||
      m.class.toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div style={{ display: 'flex', height: '60vh', alignItems: 'center', justifyContent: 'center' }}>
        <div style={spinnerStyle} />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Top action bar */}
      <div style={actionHeader}>
        {/* Search */}
        <div style={searchWrapper} className="glass-panel">
          <Search size={18} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="Search by name, admission no, or class..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={searchInputStyle}
          />
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          {/* CSV file trigger */}
          <input 
            type="file" 
            ref={fileInputRef} 
            style={{ display: 'none' }} 
            accept=".csv"
            onChange={handleCsvSelect}
          />
          <button className="btn btn-secondary" onClick={handleTriggerFileInput}>
            <Upload size={16} />
            <span>Import CSV</span>
          </button>
          
          <button className="btn btn-primary" onClick={handleOpenAdd}>
            <Plus size={16} />
            <span>Add Member</span>
          </button>
        </div>
      </div>

      {/* Directory Table */}
      {filteredMembers.length > 0 ? (
        <div className="table-container glass-panel">
          <table className="glass-table">
            <thead>
              <tr>
                <th>Admission No</th>
                <th>Name</th>
                <th>Class</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((m) => (
                <tr key={m.id}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: '0.88rem', color: 'var(--primary)' }}>
                    {m.admissionNumber}
                  </td>
                  <td style={{ fontWeight: 600 }}>{m.name}</td>
                  <td>{m.class}</td>
                  <td style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{m.email || '-'}</td>
                  <td style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{m.phone || '-'}</td>
                  <td>
                    <span className={`badge ${m.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                      {m.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button 
                        className="btn btn-secondary" 
                        style={{ padding: '6px 8px' }}
                        onClick={() => handleOpenEdit(m)}
                        title="Edit member"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button 
                        className="btn btn-danger" 
                        style={{ padding: '6px 8px', background: 'rgba(255, 59, 48, 0.05)' }}
                        onClick={() => handleOpenDelete(m)}
                        title="Delete member"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="glass-panel empty-state">
          <Users size={48} />
          <h3>No Members Found</h3>
          <p style={{ margin: '8px 0 16px', color: 'var(--text-secondary)' }}>
            {searchQuery ? 'Adjust search inputs or clear filters.' : 'Your association roster is currently empty.'}
          </p>
          {!searchQuery && (
            <div style={{ display: 'flex', gap: '12px' }}>
              <button className="btn btn-secondary" onClick={handleTriggerFileInput}>
                <Upload size={16} />
                <span>Import CSV Roster</span>
              </button>
              <button className="btn btn-primary" onClick={handleOpenAdd}>
                <Plus size={16} />
                <span>Add Member Manually</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ADD MEMBER MODAL */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Add Association Member">
        <form onSubmit={handleAddSubmit} style={formStyle}>
          <div className="form-group">
            <label className="form-label">Admission Number *</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="e.g., CS22B1001"
              value={admissionNumber}
              onChange={(e) => setAdmissionNumber(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="e.g., John Doe"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div style={formGrid}>
            <div className="form-group">
              <label className="form-label">Class / Section *</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="e.g., CS-A"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Status *</label>
              <select 
                className="form-input form-select"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
              >
                <option value="active">Active member</option>
                <option value="inactive">Inactive / Resigned</option>
              </select>
            </div>
          </div>

          <div style={formGrid}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input 
                type="email" 
                className="form-input" 
                placeholder="john@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input 
                type="tel" 
                className="form-input" 
                placeholder="10-digit number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div style={modalButtons}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Add Member
            </button>
          </div>
        </form>
      </Modal>

      {/* EDIT MEMBER MODAL */}
      <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Modify Member Details">
        <form onSubmit={handleEditSubmit} style={formStyle}>
          <div className="form-group">
            <label className="form-label">Admission Number *</label>
            <input 
              type="text" 
              className="form-input" 
              value={admissionNumber}
              onChange={(e) => setAdmissionNumber(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input 
              type="text" 
              className="form-input" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div style={formGrid}>
            <div className="form-group">
              <label className="form-label">Class / Section *</label>
              <input 
                type="text" 
                className="form-input" 
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Status *</label>
              <select 
                className="form-input form-select"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
              >
                <option value="active">Active member</option>
                <option value="inactive">Inactive / Resigned</option>
              </select>
            </div>
          </div>

          <div style={formGrid}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input 
                type="email" 
                className="form-input" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input 
                type="tel" 
                className="form-input" 
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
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

      {/* CSV IMPORT PREVIEW MODAL */}
      <Modal isOpen={showImportModal} onClose={() => setShowImportModal(false)} title="Import Roster Preview" size="lg">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          <div style={alertBoxStyle} className="glass-panel">
            <FileSpreadsheet size={20} color="var(--primary)" />
            <div>
              <p style={{ fontWeight: 600 }}>Parsed {csvPreview.length} member rows successfully.</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Please review rows below. Any matching Admission Numbers already in the database will be automatically skipped to prevent duplication.
              </p>
            </div>
          </div>

          {/* Import errors list */}
          {csvErrors.length > 0 && (
            <div style={errorBoxStyle}>
              <p style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <AlertCircle size={16} /> Skipped rows / Formatting issues ({csvErrors.length}):
              </p>
              <ul style={{ paddingLeft: '20px', fontSize: '0.8rem', marginTop: '6px' }}>
                {csvErrors.slice(0, 4).map((err, i) => <li key={i}>{err}</li>)}
                {csvErrors.length > 4 && <li>...and {csvErrors.length - 4} more rows</li>}
              </ul>
            </div>
          )}

          {/* Preview grid */}
          <div style={{ maxHeight: '250px', overflowY: 'auto', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '6px' }}>
            <table className="glass-table" style={{ fontSize: '0.85rem' }}>
              <thead>
                <tr>
                  <th style={{ padding: '10px' }}>Admission Number</th>
                  <th style={{ padding: '10px' }}>Name</th>
                  <th style={{ padding: '10px' }}>Class</th>
                  <th style={{ padding: '10px' }}>Email</th>
                  <th style={{ padding: '10px' }}>Phone</th>
                </tr>
              </thead>
              <tbody>
                {csvPreview.slice(0, 50).map((row, i) => (
                  <tr key={i}>
                    <td style={{ padding: '10px', fontFamily: 'var(--font-mono)', color: 'var(--primary)' }}>{row.admissionNumber}</td>
                    <td style={{ padding: '10px', fontWeight: 600 }}>{row.name}</td>
                    <td style={{ padding: '10px' }}>{row.class}</td>
                    <td style={{ padding: '10px' }}>{row.email || '-'}</td>
                    <td style={{ padding: '10px' }}>{row.phone || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {csvPreview.length > 50 && (
              <p style={{ textAlign: 'center', padding: '10px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Showing first 50 rows.
              </p>
            )}
          </div>

          <div style={modalButtons}>
            <button className="btn btn-secondary" onClick={() => setShowImportModal(false)} disabled={importing}>
              Cancel Import
            </button>
            <button className="btn btn-primary" onClick={handleUploadCsv} disabled={importing}>
              <Check size={16} />
              <span>{importing ? 'Processing database write...' : `Confirm Import Roster (${csvPreview.length} rows)`}</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* DELETE CONFIRMATION MODAL */}
      <Modal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} title="Confirm Member Delete" size="sm">
        <div style={{ textAlign: 'center' }}>
          <div style={warningIconWrapper}>
            <AlertCircle size={32} color="var(--error)" />
          </div>
          <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff', margin: '14px 0 6px' }}>
            Delete Member Profile?
          </h4>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: '1.4', marginBottom: '20px' }}>
            Are you sure you want to remove <strong>{selectedMember?.name}</strong> ({selectedMember?.admissionNumber}) from the roster? This does not delete their past attendance history.
          </p>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowDeleteModal(false)}>
              Cancel
            </button>
            <button className="btn btn-danger" style={{ flex: 1 }} onClick={handleDeleteConfirm}>
              Confirm Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// Styling
const spinnerStyle: React.CSSProperties = {
  width: '40px',
  height: '40px',
  border: '3px solid rgba(0, 255, 136, 0.1)',
  borderTopColor: 'var(--primary)',
  borderRadius: '50%',
  animation: 'spin 1s linear infinite'
};

const actionHeader: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: '16px',
  flexWrap: 'wrap'
};

const searchWrapper: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  padding: '6px 16px',
  background: 'rgba(23, 23, 23, 0.65)',
  borderColor: 'var(--card-border)',
  width: '100%',
  maxWidth: '400px'
};

const searchInputStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  outline: 'none',
  color: '#fff',
  fontSize: '0.95rem',
  padding: '6px 12px',
  width: '100%'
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

const alertBoxStyle: React.CSSProperties = {
  display: 'flex',
  gap: '12px',
  background: 'rgba(0, 255, 136, 0.03)',
  borderColor: 'rgba(0, 255, 136, 0.15)',
  padding: '16px',
  borderRadius: '8px'
};

const errorBoxStyle: React.CSSProperties = {
  background: 'rgba(255, 59, 48, 0.03)',
  border: '1px solid rgba(255, 59, 48, 0.15)',
  color: 'var(--error)',
  padding: '12px 16px',
  borderRadius: '8px'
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

if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.innerHTML = `
    @media (max-width: 600px) {
      div[style*="grid-template-columns: 1fr 1fr"] {
        grid-template-columns: 1fr !important;
      }
    }
  `;
  document.head.appendChild(style);
}
export default Members;
