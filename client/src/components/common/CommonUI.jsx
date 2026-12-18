import { AlertTriangle, ChevronLeft, ChevronRight, X } from 'lucide-react';

export const StatCard = ({ label, value, hint, icon: Icon, tone = 'blue' }) => (
  <div className="kpi-card">
    <div>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {hint && <div className="kpi-hint">{hint}</div>}
    </div>
    {Icon && (
      <div className={`kpi-icon ${tone}`}>
        <Icon size={20} />
      </div>
    )}
  </div>
);

const BADGE_VARIANT_MAP = {
  Active: 'badge-success',
  Present: 'badge-success',
  Approved: 'badge-success',
  'Full-time': 'badge-info',
  Inactive: 'badge-neutral',
  Absent: 'badge-danger',
  Rejected: 'badge-danger',
  Late: 'badge-warning',
  Pending: 'badge-warning',
  Intern: 'badge-info',
  Contract: 'badge-neutral',
  'Part-time': 'badge-neutral',
};

export const StatusBadge = ({ status }) => {
  const variant = BADGE_VARIANT_MAP[status] || 'badge-neutral';
  return <span className={`badge ${variant}`}>{status || '—'}</span>;
};

export const LoadingState = ({ message = 'Loading data...' }) => (
  <div className="state-box">
    <div className="spinner" />
    <div>{message}</div>
  </div>
);

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="state-box">
    {Icon && (
      <div style={{ marginBottom: 10, color: 'var(--text-muted)' }}>
        <Icon size={34} />
      </div>
    )}
    <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>{title}</div>
    {description && <div style={{ fontSize: 13, marginBottom: action ? 14 : 0 }}>{description}</div>}
    {action}
  </div>
);

export const Pagination = ({ pagination, onPageChange }) => {
  if (!pagination || pagination.total === 0) return null;
  const { page, totalPages, total, limit, hasPrevPage, hasNextPage } = pagination;
  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="pagination-bar">
      <div>
        Showing <strong>{start}</strong>–<strong>{end}</strong> of <strong>{total}</strong> records
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={!hasPrevPage}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={15} />
          Previous
        </button>
        <span style={{ fontSize: 12.5, padding: '0 4px' }}>
          Page {page} of {Math.max(totalPages, 1)}
        </span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={!hasNextPage}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
};

export const ConfirmModal = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  tone = 'danger',
  loading = false,
  onConfirm,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card" style={{ maxWidth: 430 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <AlertTriangle size={18} color={tone === 'danger' ? '#dc2626' : '#d97706'} />
            <span>{title}</span>
          </div>
          <button type="button" className="btn-ghost" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>
        <div className="modal-body">
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13.5 }}>{message}</p>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button
            type="button"
            className={`btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
