import { useCallback, useEffect, useState } from 'react';
import { Building2, Pencil, Plus, Trash2, Users, X } from 'lucide-react';
import { departmentService } from '../services/erpServices';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  ConfirmModal,
  EmptyState,
  LoadingState,
  StatCard,
  StatusBadge,
} from '../components/common/CommonUI';
import { formatDate } from '../utils/formatters';

const EMPTY_FORM = {
  name: '',
  description: '',
  departmentHead: '',
  status: 'Active',
};

const DepartmentsPage = () => {
  const toast = useToast();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchDepartments = useCallback(async () => {
    setLoading(true);
    try {
      const list = await departmentService.getAll();
      setDepartments(list || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load departments'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  const openCreateModal = () => {
    setEditingDept(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (dept) => {
    setEditingDept(dept);
    setForm({
      name: dept.name || '',
      description: dept.description || '',
      departmentHead: dept.departmentHead || '',
      status: dept.status || 'Active',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Department name is required');
      return;
    }

    setSaving(true);
    try {
      if (editingDept) {
        await departmentService.update(editingDept._id, {
          name: form.name.trim(),
          description: form.description.trim(),
          departmentHead: form.departmentHead.trim(),
          status: form.status,
        });
        toast.success('Department updated successfully');
      } else {
        await departmentService.create({
          name: form.name.trim(),
          description: form.description.trim(),
          departmentHead: form.departmentHead.trim(),
          status: form.status,
        });
        toast.success('Department created successfully');
      }
      setModalOpen(false);
      fetchDepartments();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save department'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await departmentService.remove(deleteTarget._id);
      toast.success(`Department '${deleteTarget.name}' deleted`);
      setDeleteTarget(null);
      fetchDepartments();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Cannot delete department'));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const totalAssigned = departments.reduce((sum, d) => sum + (d.employeeCount || 0), 0);
  const activeCount = departments.filter((d) => (d.status || 'Active') === 'Active').length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Department Management</h1>
          <p className="page-subtitle">
            Organize business units, heads, and monitor employee distribution.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} />
            Add Department
          </button>
        </div>
      </div>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <StatCard
          label="Total Departments"
          value={departments.length}
          icon={Building2}
          tone="blue"
        />
        <StatCard
          label="Active Departments"
          value={activeCount}
          icon={Building2}
          tone="green"
        />
        <StatCard
          label="Assigned Employees"
          value={totalAssigned}
          icon={Users}
          tone="sky"
        />
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">All Departments</h2>
            <p className="card-subtitle">
              Departments with assigned employees cannot be deleted until employees are reassigned or removed.
            </p>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading departments..." />
        ) : departments.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No departments yet"
            description="Create your first department to begin organizing employees."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
                <Plus size={14} /> Add Department
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Department Name</th>
                  <th>Description</th>
                  <th>Department Head</th>
                  <th>Employees</th>
                  <th>Status</th>
                  <th>Created Date</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {departments.map((dept) => (
                  <tr key={dept._id}>
                    <td style={{ fontWeight: 600 }}>{dept.name}</td>
                    <td style={{ color: 'var(--text-secondary)', maxWidth: 280 }}>
                      {dept.description || '—'}
                    </td>
                    <td>{dept.departmentHead || '—'}</td>
                    <td>
                      <span className="badge badge-info">{dept.employeeCount ?? 0}</span>
                    </td>
                    <td>
                      <StatusBadge status={dept.status || 'Active'} />
                    </td>
                    <td>{formatDate(dept.createdDate || dept.createdAt)}</td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
                        <button
                          type="button"
                          className="btn-ghost"
                          title="Edit Department"
                          onClick={() => openEditModal(dept)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost"
                          title={
                            dept.employeeCount > 0
                              ? 'Cannot delete department with assigned employees'
                              : 'Delete Department'
                          }
                          onClick={() => setDeleteTarget(dept)}
                          style={{
                            color: dept.employeeCount > 0 ? 'var(--text-muted)' : 'var(--danger)',
                          }}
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
        )}
      </div>

      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h2 className="card-title">
                {editingDept ? `Edit ${editingDept.name}` : 'Add Department'}
              </h2>
              <button type="button" className="btn-ghost" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="form-group">
                  <label className="form-label">
                    Department Name <span className="req">*</span>
                  </label>
                  <input
                    className="input"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Engineering"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Department Head</label>
                  <input
                    className="input"
                    value={form.departmentHead}
                    onChange={(e) => setForm((p) => ({ ...p, departmentHead: e.target.value }))}
                    placeholder="e.g. Head of Engineering"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="select"
                    value={form.status}
                    onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    rows={3}
                    className="textarea"
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Brief overview of responsibilities..."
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
                  {saving ? 'Saving...' : editingDept ? 'Update Department' : 'Create Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Department"
        message={
          deleteTarget?.employeeCount > 0
            ? `'${deleteTarget.name}' currently has ${deleteTarget.employeeCount} employee(s) assigned. Attempting to delete will be blocked by the server.`
            : `Are you sure you want to permanently delete '${deleteTarget?.name}'?`
        }
        confirmLabel="Delete Department"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default DepartmentsPage;
