import { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { employeeService, leaveService } from '../services/erpServices';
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
import { formatDate } from '../utils/formatters';

const LEAVE_TYPES = [
  'Annual Leave',
  'Sick Leave',
  'Casual Leave',
  'Maternity/Paternity Leave',
  'Unpaid Leave',
];

const TODAY_ISO = new Date().toISOString().slice(0, 10);

const LeaveManagementPage = () => {
  const toast = useToast();
  const { settings } = useSettings();

  const [leaves, setLeaves] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    currentlyOnLeave: 0,
  });
  const [pagination, setPagination] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  const [statusTab, setStatusTab] = useState('');
  const [leaveTypeFilter, setLeaveTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [applyOpen, setApplyOpen] = useState(false);
  const [form, setForm] = useState({
    employee: '',
    leaveType: 'Annual Leave',
    startDate: TODAY_ISO,
    endDate: TODAY_ISO,
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const [reviewModal, setReviewModal] = useState(null);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewing, setReviewing] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    employeeService
      .getAll({ limit: 100 })
      .then((res) => setEmployees(res.data || []))
      .catch(() => {});
  }, []);

  const fetchLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const [listRes, summaryRes] = await Promise.all([
        leaveService.getAll({
          status: statusTab,
          leaveType: leaveTypeFilter,
          search: search.trim(),
          page,
          limit: settings.defaultPageSize || 10,
        }),
        leaveService.getSummary(),
      ]);
      setLeaves(listRes.data || []);
      setPagination(listRes.pagination || null);
      if (summaryRes) setSummary(summaryRes);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load leave requests'));
    } finally {
      setLoading(false);
    }
  }, [statusTab, leaveTypeFilter, search, page, settings.defaultPageSize, toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLeaves();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchLeaves]);

  const openApplyModal = () => {
    setForm({
      employee: employees[0]?._id || '',
      leaveType: 'Annual Leave',
      startDate: TODAY_ISO,
      endDate: TODAY_ISO,
      reason: '',
    });
    setApplyOpen(true);
  };

  const handleApplyLeave = async (e) => {
    e.preventDefault();
    if (!form.employee) {
      toast.error('Please select an employee');
      return;
    }
    if (form.endDate < form.startDate) {
      toast.error('End date cannot be earlier than start date');
      return;
    }
    if (form.reason.trim().length < 3) {
      toast.error('Please enter a brief leave reason (at least 3 characters)');
      return;
    }

    setSubmitting(true);
    try {
      await leaveService.apply({
        employee: form.employee,
        leaveType: form.leaveType,
        startDate: form.startDate,
        endDate: form.endDate,
        reason: form.reason.trim(),
      });
      toast.success('Leave request submitted successfully');
      setApplyOpen(false);
      fetchLeaves();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to submit leave request'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewModal) return;
    setReviewing(true);
    try {
      await leaveService.review(reviewModal.leave._id, {
        status: reviewModal.action,
        reviewComment: reviewComment.trim(),
        reviewedBy: settings.adminName || 'HR Administrator',
      });
      toast.success(`Leave request ${reviewModal.action.toLowerCase()}`);
      setReviewModal(null);
      setReviewComment('');
      fetchLeaves();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update leave status'));
    } finally {
      setReviewing(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await leaveService.remove(deleteTarget._id);
      toast.success('Leave record deleted');
      setDeleteTarget(null);
      fetchLeaves();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete leave record'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Leave Management</h1>
          <p className="page-subtitle">
            Submit leave applications, validate overlaps, and approve or reject team requests.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={openApplyModal}
            disabled={employees.length === 0}
          >
            <Plus size={16} />
            Apply for Leave
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <StatCard label="Pending Requests" value={summary.pending} icon={Clock} tone="amber" />
        <StatCard label="Approved Requests" value={summary.approved} icon={CheckCircle2} tone="green" />
        <StatCard label="Rejected Requests" value={summary.rejected} icon={XCircle} tone="sky" />
        <StatCard label="Currently on Leave" value={summary.currentlyOnLeave} icon={CalendarClock} tone="blue" />
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="tabs">
            {[
              { label: 'All Requests', value: '' },
              { label: 'Pending', value: 'Pending' },
              { label: 'Approved', value: 'Approved' },
              { label: 'Rejected', value: 'Rejected' },
            ].map((tab) => (
              <button
                key={tab.label}
                type="button"
                className={`tab-btn ${statusTab === tab.value ? 'active' : ''}`}
                onClick={() => {
                  setStatusTab(tab.value);
                  setPage(1);
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="toolbar-group">
            <div className="search-input-wrap" style={{ width: 220 }}>
              <Search size={15} />
              <input
                type="search"
                className="input"
                placeholder="Search employee..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <select
              className="select"
              style={{ width: 185 }}
              value={leaveTypeFilter}
              onChange={(e) => {
                setLeaveTypeFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by leave type"
            >
              <option value="">All Leave Types</option>
              {LEAVE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading leave requests..." />
        ) : leaves.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="No leave requests found"
            description="Apply for leave or switch status tabs to view historical requests."
            action={
              employees.length > 0 && (
                <button type="button" className="btn btn-primary btn-sm" onClick={openApplyModal}>
                  <Plus size={14} /> Apply for Leave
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
                    <th>Employee</th>
                    <th>Leave Type</th>
                    <th>Dates</th>
                    <th>Days</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {leaves.map((leave) => (
                    <tr key={leave._id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{leave.employee?.fullName || '—'}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {leave.employee?.employeeId || ''} •{' '}
                          {leave.employee?.department?.name || '—'}
                        </div>
                      </td>
                      <td>{leave.leaveType}</td>
                      <td>
                        <div>{formatDate(leave.startDate)}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          to {formatDate(leave.endDate)}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-neutral">{leave.totalDays}d</span>
                      </td>
                      <td style={{ maxWidth: 240, color: 'var(--text-secondary)' }}>
                        <div>{leave.reason}</div>
                        {leave.reviewComment && (
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                            Note: {leave.reviewComment}
                          </div>
                        )}
                      </td>
                      <td>
                        <StatusBadge status={leave.status} />
                      </td>
                      <td>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
                          {leave.status === 'Pending' && (
                            <>
                              <button
                                type="button"
                                className="btn-ghost"
                                title="Approve Leave"
                                onClick={() => {
                                  setReviewComment('');
                                  setReviewModal({ leave, action: 'Approved' });
                                }}
                                style={{ color: 'var(--success)' }}
                              >
                                <Check size={16} />
                              </button>
                              <button
                                type="button"
                                className="btn-ghost"
                                title="Reject Leave"
                                onClick={() => {
                                  setReviewComment('');
                                  setReviewModal({ leave, action: 'Rejected' });
                                }}
                                style={{ color: 'var(--warning)' }}
                              >
                                <X size={16} />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            className="btn-ghost"
                            title="Delete Leave Record"
                            onClick={() => setDeleteTarget(leave)}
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

      {/* Apply for Leave Modal */}
      {applyOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h2 className="card-title">Apply for Leave</h2>
              <button type="button" className="btn-ghost" onClick={() => setApplyOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleApplyLeave}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="form-group">
                  <label className="form-label">
                    Employee <span className="req">*</span>
                  </label>
                  <select
                    className="select"
                    value={form.employee}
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

                <div className="form-group">
                  <label className="form-label">
                    Leave Type <span className="req">*</span>
                  </label>
                  <select
                    className="select"
                    value={form.leaveType}
                    onChange={(e) => setForm((p) => ({ ...p, leaveType: e.target.value }))}
                  >
                    {LEAVE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">
                      Start Date <span className="req">*</span>
                    </label>
                    <input
                      type="date"
                      className="input"
                      value={form.startDate}
                      onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      End Date <span className="req">*</span>
                    </label>
                    <input
                      type="date"
                      className="input"
                      value={form.endDate}
                      onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Reason <span className="req">*</span>
                  </label>
                  <textarea
                    rows={3}
                    className="textarea"
                    value={form.reason}
                    onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
                    placeholder="Provide reason for leave..."
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setApplyOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Approve / Reject Modal */}
      {reviewModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card" style={{ maxWidth: 440 }}>
            <div className="modal-header">
              <h2 className="card-title">
                {reviewModal.action === 'Approved' ? 'Approve Leave Request' : 'Reject Leave Request'}
              </h2>
              <button type="button" className="btn-ghost" onClick={() => setReviewModal(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleReviewSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                  <strong>{reviewModal.leave.employee?.fullName}</strong> —{' '}
                  {reviewModal.leave.leaveType} ({reviewModal.leave.totalDays} day(s) from{' '}
                  {formatDate(reviewModal.leave.startDate)} to{' '}
                  {formatDate(reviewModal.leave.endDate)})
                </div>
                <div className="form-group">
                  <label className="form-label">Review Comment (Optional)</label>
                  <textarea
                    rows={2}
                    className="textarea"
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Add an optional note for the employee..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setReviewModal(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`btn ${reviewModal.action === 'Approved' ? 'btn-primary' : 'btn-danger'}`}
                  disabled={reviewing}
                >
                  {reviewing ? 'Updating...' : `Confirm ${reviewModal.action}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Leave Record"
        message={`Delete the ${deleteTarget?.leaveType || ''} request for ${deleteTarget?.employee?.fullName || 'this employee'}?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default LeaveManagementPage;
