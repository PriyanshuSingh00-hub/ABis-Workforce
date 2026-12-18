import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Pencil, Phone, Trash2 } from 'lucide-react';
import { employeeService } from '../services/erpServices';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { ConfirmModal, LoadingState, StatusBadge } from '../components/common/CommonUI';
import { formatDate, getInitials } from '../utils/formatters';

const EmployeeProfilePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    employeeService
      .getById(id)
      .then((data) => {
        if (active) setEmployee(data);
      })
      .catch((err) => {
        toast.error(getErrorMessage(err, 'Employee not found'));
        navigate('/employees');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, navigate, toast]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await employeeService.remove(id);
      toast.success('Employee deleted successfully');
      navigate('/employees');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete employee'));
      setDeleting(false);
    }
  };

  if (loading) {
    return <LoadingState message="Loading employee profile..." />;
  }

  if (!employee) return null;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: '50%',
              background: 'var(--accent-soft)',
              color: 'var(--accent)',
              fontWeight: 700,
              fontSize: 18,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {getInitials(employee.fullName)}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 className="page-title">{employee.fullName}</h1>
              <span className="badge badge-info">{employee.employeeId}</span>
              <StatusBadge status={employee.status} />
            </div>
            <p className="page-subtitle">
              {employee.designation} • {employee.department?.name || 'Unassigned Department'}
            </p>
          </div>
        </div>

        <div className="page-actions">
          <Link to="/employees" className="btn btn-secondary">
            <ArrowLeft size={16} />
            Back to Directory
          </Link>
          <Link to={`/employees/${employee._id}/edit`} className="btn btn-primary">
            <Pencil size={16} />
            Edit Employee
          </Link>
          <button type="button" className="btn btn-danger" onClick={() => setConfirmOpen(true)}>
            <Trash2 size={16} />
            Delete
          </button>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Personal Details</h2>
          </div>
          <div className="card-body detail-grid">
            <div>
              <div className="detail-item-label">Full Name</div>
              <div className="detail-item-value">{employee.fullName}</div>
            </div>
            <div>
              <div className="detail-item-label">Employee ID</div>
              <div className="detail-item-value">{employee.employeeId}</div>
            </div>
            <div>
              <div className="detail-item-label">Date of Birth</div>
              <div className="detail-item-value">{formatDate(employee.dateOfBirth)}</div>
            </div>
            <div>
              <div className="detail-item-label">Gender</div>
              <div className="detail-item-value">{employee.gender || '—'}</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Professional Details</h2>
          </div>
          <div className="card-body detail-grid">
            <div>
              <div className="detail-item-label">Department</div>
              <div className="detail-item-value">{employee.department?.name || '—'}</div>
            </div>
            <div>
              <div className="detail-item-label">Designation</div>
              <div className="detail-item-value">{employee.designation}</div>
            </div>
            <div>
              <div className="detail-item-label">Employment Type</div>
              <div className="detail-item-value">
                <StatusBadge status={employee.employmentType} />
              </div>
            </div>
            <div>
              <div className="detail-item-label">Joining Date</div>
              <div className="detail-item-value">{formatDate(employee.joiningDate)}</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Contact Information</h2>
          </div>
          <div className="card-body detail-grid">
            <div>
              <div className="detail-item-label">Email</div>
              <div className="detail-item-value" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Mail size={14} color="var(--text-secondary)" />
                {employee.email}
              </div>
            </div>
            <div>
              <div className="detail-item-label">Phone</div>
              <div className="detail-item-value" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Phone size={14} color="var(--text-secondary)" />
                {employee.phone}
              </div>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <div className="detail-item-label">Address</div>
              <div className="detail-item-value">{employee.address || '—'}</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Emergency Contact</h2>
          </div>
          <div className="card-body detail-grid">
            <div>
              <div className="detail-item-label">Contact Name</div>
              <div className="detail-item-value">{employee.emergencyContact?.name || '—'}</div>
            </div>
            <div>
              <div className="detail-item-label">Contact Phone</div>
              <div className="detail-item-value">{employee.emergencyContact?.phone || '—'}</div>
            </div>
            <div>
              <div className="detail-item-label">Relationship</div>
              <div className="detail-item-value">
                {employee.emergencyContact?.relationship || '—'}
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Delete Employee"
        message={`Are you sure you want to remove ${employee.fullName} (${employee.employeeId}) from the active directory?`}
        confirmLabel="Delete Employee"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
};

export default EmployeeProfilePage;
