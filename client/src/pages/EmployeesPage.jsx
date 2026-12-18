import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eye, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { departmentService, employeeService } from '../services/erpServices';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useSettings } from '../context/SettingsContext';
import {
  ConfirmModal,
  EmptyState,
  LoadingState,
  Pagination,
  StatusBadge,
} from '../components/common/CommonUI';
import { formatDate } from '../utils/formatters';

const EmployeesPage = () => {
  const toast = useToast();
  const { settings } = useSettings();
  const [searchParams, setSearchParams] = useSearchParams();

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [department, setDepartment] = useState(searchParams.get('department') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [sortBy, setSortBy] = useState('createdAt');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Sync URL ?search= updates from topbar search
  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    setSearch(urlSearch);
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    departmentService
      .getAll()
      .then((list) => setDepartments(list || []))
      .catch(() => {});
  }, []);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await employeeService.getAll({
        search: search.trim(),
        department,
        status,
        sortBy,
        order,
        page,
        limit: settings.defaultPageSize || 10,
      });
      setEmployees(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load employees'));
    } finally {
      setLoading(false);
    }
  }, [search, department, status, sortBy, order, page, settings.defaultPageSize, toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEmployees();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchEmployees]);

  const handleToggleStatus = async (emp) => {
    const nextStatus = emp.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await employeeService.updateStatus(emp._id, nextStatus);
      toast.success(`${emp.fullName} marked as ${nextStatus}`);
      fetchEmployees();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update employee status'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await employeeService.remove(deleteTarget._id);
      toast.success(`${deleteTarget.fullName} removed from active directory`);
      setDeleteTarget(null);
      fetchEmployees();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete employee'));
    } finally {
      setDeleting(false);
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setDepartment('');
    setStatus('');
    setSortBy('createdAt');
    setOrder('desc');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Employee Directory</h1>
          <p className="page-subtitle">
            Search, filter, manage profiles, and maintain your organization roster.
          </p>
        </div>
        <div className="page-actions">
          <Link to="/employees/new" className="btn btn-primary">
            <Plus size={16} />
            Register Employee
          </Link>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-group" style={{ flex: 1 }}>
            <div className="search-input-wrap" style={{ flex: '1 1 240px', maxWidth: 320 }}>
              <Search size={15} />
              <input
                type="search"
                className="input"
                placeholder="Search name, email, or ABIS ID..."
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
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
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
              style={{ width: 150 }}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by status"
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="toolbar-group">
            <select
              className="select"
              style={{ width: 155 }}
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              aria-label="Sort field"
            >
              <option value="createdAt">Newest Added</option>
              <option value="fullName">Name</option>
              <option value="employeeId">Employee ID</option>
              <option value="joiningDate">Joining Date</option>
              <option value="status">Status</option>
            </select>

            <select
              className="select"
              style={{ width: 120 }}
              value={order}
              onChange={(e) => {
                setOrder(e.target.value);
                setPage(1);
              }}
              aria-label="Sort order"
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>

            {(search || department || status) && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleResetFilters}>
                Clear
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading employee records..." />
        ) : employees.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No employees found"
            description="Try adjusting your search or filter criteria, or register a new employee."
            action={
              <Link to="/employees/new" className="btn btn-primary btn-sm">
                <Plus size={14} /> Register Employee
              </Link>
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Employee ID</th>
                    <th>Employee Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Department</th>
                    <th>Designation</th>
                    <th>Joining Date</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => (
                    <tr key={emp._id}>
                      <td>
                        <Link
                          to={`/employees/${emp._id}`}
                          style={{ color: 'var(--accent)', fontWeight: 600 }}
                        >
                          {emp.employeeId}
                        </Link>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{emp.fullName}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                          {emp.employmentType}
                        </div>
                      </td>
                      <td>{emp.email}</td>
                      <td>{emp.phone}</td>
                      <td>{emp.department?.name || '—'}</td>
                      <td>{emp.designation}</td>
                      <td>{formatDate(emp.joiningDate)}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(emp)}
                          title="Click to toggle Active / Inactive status"
                          style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                        >
                          <StatusBadge status={emp.status} />
                        </button>
                      </td>
                      <td>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
                          <Link
                            to={`/employees/${emp._id}`}
                            className="btn-ghost"
                            title="View Profile"
                            aria-label={`View ${emp.fullName}`}
                          >
                            <Eye size={16} />
                          </Link>
                          <Link
                            to={`/employees/${emp._id}/edit`}
                            className="btn-ghost"
                            title="Edit Employee"
                            aria-label={`Edit ${emp.fullName}`}
                          >
                            <Pencil size={16} />
                          </Link>
                          <button
                            type="button"
                            className="btn-ghost"
                            title="Delete Employee"
                            aria-label={`Delete ${emp.fullName}`}
                            onClick={() => setDeleteTarget(emp)}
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

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Employee"
        message={
          deleteTarget
            ? `Are you sure you want to remove ${deleteTarget.fullName} (${deleteTarget.employeeId}) from the active directory?`
            : ''
        }
        confirmLabel="Delete Employee"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default EmployeesPage;
