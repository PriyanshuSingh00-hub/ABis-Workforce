import { useCallback, useEffect, useState } from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { attendanceService, departmentService, employeeService } from '../services/erpServices';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useSettings } from '../context/SettingsContext';
import {
  ConfirmModal,
  EmptyState,
  LoadingState,
  Pagination,
  StatCard,
  StatusBadge,
} from '../components/common/CommonUI';
import { formatDate, toDateInputValue } from '../utils/formatters';

const TODAY_ISO = new Date().toISOString().slice(0, 10);

const EMPTY_FORM = {
  employee: '',
  date: TODAY_ISO,
  status: 'Present',
  checkIn: '09:30',
  checkOut: '18:00',
  notes: '',
};

const AttendancePage = () => {
  const toast = useToast();
  const { settings } = useSettings();

  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({ total: 0, present: 0, absent: 0, late: 0 });
  const [pagination, setPagination] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    Promise.all([
      employeeService.getAll({ limit: 100 }),
      departmentService.getAll(),
    ])
      .then(([empRes, deptList]) => {
        setEmployees(empRes.data || []);
        setDepartments(deptList || []);
      })
      .catch(() => {});
  }, []);

  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const res = await attendanceService.getAll({
        search: search.trim(),
        employee: employeeFilter,
        department: departmentFilter,
        status: statusFilter,
        startDate,
        endDate,
        page,
        limit: settings.defaultPageSize || 10,
      });
      setRecords(res.data || []);
      setSummary(res.summary || { total: 0, present: 0, absent: 0, late: 0 });
      setPagination(res.pagination || null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load attendance records'));
    } finally {
      setLoading(false);
    }
  }, [
    search,
    employeeFilter,
    departmentFilter,
    statusFilter,
    startDate,
    endDate,
    page,
    settings.defaultPageSize,
    toast,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAttendance();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchAttendance]);

  const openCreateModal = () => {
    setEditingRecord(null);
    setForm({
      ...EMPTY_FORM,
      employee: employees[0]?._id || '',
      checkIn: settings.workStartTime || '09:30',
    });
    setModalOpen(true);
  };

  const openEditModal = (rec) => {
    setEditingRecord(rec);
    setForm({
      employee: rec.employee?._id || '',
      date: toDateInputValue(rec.date),
      status: rec.status || 'Present',
      checkIn: rec.checkIn || '',
      checkOut: rec.checkOut || '',
      notes: rec.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editingRecord && !form.employee) {
      toast.error('Please select an employee');
      return;
    }
    if (!form.date) {
      toast.error('Please select a date');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        date: form.date,
        status: form.status,
        checkIn: form.status === 'Absent' ? '' : form.checkIn,
        checkOut: form.status === 'Absent' ? '' : form.checkOut,
        notes: form.notes.trim(),
      };

      if (editingRecord) {
        await attendanceService.update(editingRecord._id, payload);
        toast.success('Attendance record updated');
      } else {
        await attendanceService.create({ ...payload, employee: form.employee });
        toast.success('Attendance recorded successfully');
      }
      setModalOpen(false);
      fetchAttendance();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save attendance record'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await attendanceService.remove(deleteTarget._id);
      toast.success('Attendance record deleted');
      setDeleteTarget(null);
      fetchAttendance();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete attendance record'));
    } finally {
      setDeleting(false);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setEmployeeFilter('');
    setDepartmentFilter('');
    setStatusFilter('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance Management</h1>
          <p className="page-subtitle">
            Log daily check-ins, track late arrivals, and review attendance history.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={openCreateModal}
            disabled={employees.length === 0}
          >
            <Plus size={16} />
            Mark Attendance
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <StatCard label="Total Logs (Filtered)" value={summary.total} icon={CalendarCheck2} tone="blue" />
        <StatCard label="Present" value={summary.present} icon={CheckCircle2} tone="green" />
        <StatCard label="Late Arrivals" value={summary.late} icon={Clock} tone="amber" />
        <StatCard label="Absent" value={summary.absent} icon={XCircle} tone="sky" />
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-group" style={{ flex: 1 }}>
            <div className="search-input-wrap" style={{ flex: '1 1 200px', maxWidth: 260 }}>
              <Search size={15} />
              <input
                type="search"
                className="input"
                placeholder="Search employee name or ID..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <select
              className="select"
              style={{ width: 175 }}
              value={employeeFilter}
              onChange={(e) => {
                setEmployeeFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by employee"
            >
              <option value="">All Employees</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.employeeId} — {emp.fullName}
                </option>
              ))}
            </select>

            <select
              className="select"
              style={{ width: 165 }}
              value={departmentFilter}
              onChange={(e) => {
                setDepartmentFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by department"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </select>

            <select
              className="select"
              style={{ width: 135 }}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by status"
            >
              <option value="">All Statuses</option>
              <option value="Present">Present</option>
              <option value="Late">Late</option>
              <option value="Absent">Absent</option>
            </select>
          </div>

          <div className="toolbar-group">
            <input
              type="date"
              className="input"
              style={{ width: 145 }}
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              title="From date"
              aria-label="Start date filter"
            />
            <input
              type="date"
              className="input"
              style={{ width: 145 }}
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              title="To date"
              aria-label="End date filter"
            />
            {(search || employeeFilter || departmentFilter || statusFilter || startDate || endDate) && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>
                Clear
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading attendance logs..." />
        ) : records.length === 0 ? (
          <EmptyState
            icon={CalendarCheck2}
            title="No attendance records found"
            description="Record daily employee attendance or adjust your date and employee filters."
            action={
              employees.length > 0 && (
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
                  <Plus size={14} /> Mark Attendance
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Check-In</th>
                    <th>Check-Out</th>
                    <th>Status</th>
                    <th>Notes</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((rec) => (
                    <tr key={rec._id}>
                      <td style={{ fontWeight: 500 }}>{formatDate(rec.date)}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{rec.employee?.fullName || '—'}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {rec.employee?.employeeId || ''}
                        </div>
                      </td>
                      <td>{rec.employee?.department?.name || '—'}</td>
                      <td>{rec.checkIn || '—'}</td>
                      <td>{rec.checkOut || '—'}</td>
                      <td>
                        <StatusBadge status={rec.status} />
                      </td>
                      <td style={{ color: 'var(--text-secondary)', maxWidth: 220 }}>
                        {rec.notes || '—'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
                          <button
                            type="button"
                            className="btn-ghost"
                            title="Edit Attendance"
                            onClick={() => openEditModal(rec)}
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            className="btn-ghost"
                            title="Delete Attendance"
                            onClick={() => setDeleteTarget(rec)}
                            style={{ color: 'var(--danger)' }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h2 className="card-title">
                {editingRecord ? 'Edit Attendance Record' : 'Mark Attendance'}
              </h2>
              <button type="button" className="btn-ghost" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="form-group">
                  <label className="form-label">
                    Employee <span className="req">*</span>
                  </label>
                  <select
                    className="select"
                    value={form.employee}
                    disabled={Boolean(editingRecord)}
                    onChange={(e) => setForm((p) => ({ ...p, employee: e.target.value }))}
                    required
                  >
                    <option value="">Select employee</option>
                    {employees.map((emp) => (
                      <option key={emp._id} value={emp._id}>
                        {emp.employeeId} — {emp.fullName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">
                      Date <span className="req">*</span>
                    </label>
                    <input
                      type="date"
                      className="input"
                      value={form.date}
                      onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      Status <span className="req">*</span>
                    </label>
                    <select
                      className="select"
                      value={form.status}
                      onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                    >
                      <option value="Present">Present</option>
                      <option value="Late">Late</option>
                      <option value="Absent">Absent</option>
                    </select>
                  </div>
                </div>

                {form.status !== 'Absent' && (
                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label">Check-In Time</label>
                      <input
                        type="time"
                        className="input"
                        value={form.checkIn}
                        onChange={(e) => setForm((p) => ({ ...p, checkIn: e.target.value }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Check-Out Time</label>
                      <input
                        type="time"
                        className="input"
                        value={form.checkOut}
                        onChange={(e) => setForm((p) => ({ ...p, checkOut: e.target.value }))}
                      />
                    </div>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    rows={2}
                    className="textarea"
                    value={form.notes}
                    onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                    placeholder="Optional remarks (e.g. WFH, delayed transit)..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingRecord ? 'Update Record' : 'Save Attendance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Attendance Record"
        message={`Delete the attendance entry for ${deleteTarget?.employee?.fullName || 'this employee'} on ${formatDate(deleteTarget?.date)}?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default AttendancePage;
