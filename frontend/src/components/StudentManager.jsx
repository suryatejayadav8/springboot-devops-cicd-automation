import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Eye,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { isRemoteWithoutApiBase, studentApi } from '../api/client';

const EMPTY_FORM = {
  name: '',
  email: '',
  course: '',
  age: '',
  phone: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateStudentForm(form) {
  const name = form.name.trim();
  const email = form.email.trim();
  const course = form.course.trim();
  const phone = form.phone.trim();
  const ageNum = Number(form.age);

  if (!name) return 'Full Name is required.';
  if (name.length > 100) return 'Full Name cannot exceed 100 characters.';
  if (!email || !EMAIL_PATTERN.test(email)) return 'Please enter a valid email address.';
  if (!course) return 'Course / Department is required.';
  if (!Number.isInteger(ageNum) || ageNum < 1 || ageNum > 120) {
    return 'Age must be a whole number between 1 and 120.';
  }
  if (!phone) return 'Phone number is required.';
  if (phone.length > 20) return 'Phone number cannot exceed 20 characters.';
  return '';
}

export default function StudentManager({ onDataChanged }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [searchMode, setSearchMode] = useState('name');
  const [searchQuery, setSearchQuery] = useState('');

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const missingProdBackend = isRemoteWithoutApiBase();

  const loadStudents = async (query = '') => {
    setLoading(true);
    setError('');
    try {
      const data = await studentApi.getAll(query);
      setStudents(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to fetch students from backend API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const handleSearch = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const trimmed = searchQuery.trim();
    if (!trimmed) {
      await loadStudents('');
      return;
    }

    if (searchMode === 'id') {
      if (!/^\d+$/.test(trimmed)) {
        setError('Please enter a numeric Student ID when searching by ID.');
        return;
      }
      setLoading(true);
      try {
        const student = await studentApi.getById(trimmed);
        setStudents(student ? [student] : []);
      } catch (err) {
        setStudents([]);
        setError(err.message || `Student not found with ID ${trimmed}`);
      } finally {
        setLoading(false);
      }
      return;
    }

    await loadStudents(trimmed);
  };

  const resetSearch = async () => {
    setSearchQuery('');
    setSuccess('');
    await loadStudents('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const validationError = validateStudentForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      course: form.course.trim(),
      age: Number(form.age),
      phone: form.phone.trim(),
    };

    try {
      if (editingId !== null) {
        await studentApi.update(editingId, payload);
        setSuccess(`Updated student #${editingId} (${payload.name}).`);
      } else {
        const created = await studentApi.create(payload);
        setSuccess(`Added student #${created.id} (${created.name}).`);
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadStudents(searchMode === 'name' ? searchQuery : '');
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setError(err.message || 'Unable to save student.');
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (student) => {
    setEditingId(student.id);
    setForm({
      name: student.name || '',
      email: student.email || '',
      course: student.course || '',
      age: String(student.age ?? ''),
      phone: student.phone || '',
    });
    setSelectedStudent(null);
    setError('');
    setSuccess('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
  };

  const openDetails = async (student) => {
    setSelectedStudent(student);
    setDetailLoading(true);
    try {
      const fresh = await studentApi.getById(student.id);
      if (fresh) setSelectedStudent(fresh);
    } catch {
      // Keep row snapshot if backend detail fetch fails
    } finally {
      setDetailLoading(false);
    }
  };

  const handleDelete = async (student) => {
    if (!window.confirm(`Delete student "${student.name}" (ID ${student.id})?`)) {
      return;
    }
    setError('');
    setSuccess('');
    try {
      await studentApi.remove(student.id);
      setSuccess(`Deleted student #${student.id} (${student.name}).`);
      if (editingId === student.id) {
        cancelEdit();
      }
      if (selectedStudent?.id === student.id) {
        setSelectedStudent(null);
      }
      await loadStudents(searchMode === 'name' ? searchQuery : '');
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setError(err.message || 'Failed to delete student.');
    }
  };

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="section-eyebrow">
              <Users size={14} />
              <span>Bommena Suryateja · REST API Integration</span>
            </div>
            <h2 className="section-title">Student Management System</h2>
            <p className="section-subtitle">
              Live CRUD operations connected directly to Spring Boot (<span className="mono">/api/students</span>) and MySQL 8.4.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <span className="status-pill status-muted">
              Records: {loading ? '...' : students.length}
            </span>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => loadStudents(searchMode === 'name' ? searchQuery : '')}
              disabled={loading}
            >
              <RefreshCw size={15} />
              {loading ? 'Refreshing...' : 'Refresh List'}
            </button>
          </div>
        </div>

        {missingProdBackend && (
          <div className="alert alert-warn">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>
              Backend API is not connected on this deployed domain because <span className="mono">VITE_API_BASE_URL</span> is unset. Connect a public HTTPS Spring Boot backend URL to perform live MySQL CRUD online.
            </span>
          </div>
        )}

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="alert alert-success">
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{success}</span>
          </div>
        )}

        <div className="student-split-grid">
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0 }}>{editingId !== null ? `Edit Student #${editingId}` : 'Add New Student'}</h3>
              {editingId !== null && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={cancelEdit}>
                  <X size={14} />
                  Cancel
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} noValidate style={{ display: 'grid', gap: '0.85rem' }}>
              <div className="field">
                <label htmlFor="student-name">Full Name</label>
                <input
                  id="student-name"
                  className="input"
                  required
                  maxLength={100}
                  placeholder="e.g. Bommena Suryateja"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="student-email">Email Address</label>
                <input
                  id="student-email"
                  type="email"
                  className="input"
                  required
                  placeholder="suryateja@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="student-course">Course / Department</label>
                <input
                  id="student-course"
                  className="input"
                  required
                  placeholder="e.g. Computer Science / DevOps"
                  value={form.course}
                  onChange={(e) => setForm({ ...form, course: e.target.value })}
                />
              </div>

              <div className="form-grid">
                <div className="field">
                  <label htmlFor="student-age">Age</label>
                  <input
                    id="student-age"
                    type="number"
                    min={1}
                    max={120}
                    className="input"
                    required
                    placeholder="21"
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="student-phone">Phone</label>
                  <input
                    id="student-phone"
                    className="input"
                    required
                    maxLength={20}
                    placeholder="9876543210"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <Plus size={16} />
                {submitting
                  ? 'Saving...'
                  : editingId !== null
                  ? 'Update Student'
                  : 'Create Student'}
              </button>
            </form>
          </div>

          <div className="card">
            <form
              onSubmit={handleSearch}
              style={{
                display: 'flex',
                gap: '0.6rem',
                flexWrap: 'wrap',
                marginBottom: '1rem',
                alignItems: 'center',
              }}
            >
              <select
                aria-label="Search type"
                className="input"
                style={{ width: 'auto', minWidth: '130px' }}
                value={searchMode}
                onChange={(e) => setSearchMode(e.target.value)}
              >
                <option value="name">By Name</option>
                <option value="id">By ID</option>
              </select>

              <input
                className="input"
                style={{ flex: 1, minWidth: '180px' }}
                placeholder={searchMode === 'id' ? 'Enter Student ID (e.g. 1)' : 'Search by student name...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />

              <button type="submit" className="btn btn-secondary btn-sm" disabled={loading}>
                <Search size={14} />
                Search
              </button>
              {searchQuery && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={resetSearch}>
                  Clear
                </button>
              )}
            </form>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Course</th>
                    <th>Age</th>
                    <th>Phone</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                        Loading student records from Spring Boot API...
                      </td>
                    </tr>
                  ) : students.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                        No student records found. Add a new student using the form to get started.
                      </td>
                    </tr>
                  ) : (
                    students.map((student, index) => (
                      <tr key={student.id}>
                        <td>{index + 1}</td>
                        <td className="mono">{student.id}</td>
                        <td style={{ fontWeight: 600 }}>
                          <button
                            type="button"
                            onClick={() => openDetails(student)}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              color: 'var(--text-primary)',
                              fontWeight: 600,
                              cursor: 'pointer',
                              textAlign: 'left',
                            }}
                          >
                            {student.name}
                          </button>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>{student.email}</td>
                        <td>
                          <span className="tag">{student.course}</span>
                        </td>
                        <td>{student.age}</td>
                        <td className="mono">{student.phone}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.35rem' }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              aria-label={`View ${student.name}`}
                              title="View Student Details"
                              onClick={() => openDetails(student)}
                            >
                              <Eye size={13} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              aria-label={`Edit ${student.name}`}
                              title="Edit Student"
                              onClick={() => startEdit(student)}
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              aria-label={`Delete ${student.name}`}
                              title="Delete Student"
                              onClick={() => handleDelete(student)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {selectedStudent && (
        <div className="modal-backdrop" onClick={() => setSelectedStudent(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="student-detail-title">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <div className="section-eyebrow" style={{ marginBottom: '0.15rem' }}>Student Profile</div>
                <h3 id="student-detail-title" style={{ margin: 0 }}>{selectedStudent.name}</h3>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                aria-label="Close student details"
                onClick={() => setSelectedStudent(null)}
              >
                <X size={15} />
              </button>
            </div>

            <div className="card-subtle mono" style={{ display: 'grid', gap: '0.55rem', fontSize: '0.84rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Database ID</span>
                <span>#{selectedStudent.id}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Email</span>
                <span>{selectedStudent.email}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Course / Dept</span>
                <span>{selectedStudent.course}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Age</span>
                <span>{selectedStudent.age}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Phone</span>
                <span>{selectedStudent.phone}</span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                {detailLoading ? 'Syncing latest record...' : 'Verified from /api/students'}
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => startEdit(selectedStudent)}
                >
                  <Edit3 size={13} />
                  Edit Student
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSelectedStudent(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
