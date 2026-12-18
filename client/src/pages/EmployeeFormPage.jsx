import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { departmentService, employeeService } from '../services/erpServices';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { LoadingState } from '../components/common/CommonUI';
import { toDateInputValue } from '../utils/formatters';

const INITIAL_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  gender: '',
  employeeId: '',
  department: '',
  designation: '',
  joiningDate: new Date().toISOString().slice(0, 10),
  employmentType: 'Full-time',
  status: 'Active',
  address: '',
  emergencyName: '',
  emergencyPhone: '',
  emergencyRelationship: '',
};

const EmployeeFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState(INITIAL_FORM);
  const [departments, setDepartments] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        const deptList = await departmentService.getAll();
        if (!active) return;
        setDepartments(deptList || []);

        if (isEdit) {
          const emp = await employeeService.getById(id);
          if (!active) return;
          const parts = (emp.fullName || '').trim().split(/\s+/);
          setForm({
            firstName: emp.firstName || parts[0] || '',
            lastName: emp.lastName || parts.slice(1).join(' ') || '',
            email: emp.email || '',
            phone: emp.phone || '',
            dateOfBirth: toDateInputValue(emp.dateOfBirth),
            gender: emp.gender || '',
            employeeId: emp.employeeId || '',
            department: emp.department?._id || emp.department || '',
            designation: emp.designation || '',
            joiningDate: toDateInputValue(emp.joiningDate),
            employmentType: emp.employmentType || 'Full-time',
            status: emp.status || 'Active',
            address: emp.address || '',
            emergencyName: emp.emergencyContact?.name || '',
            emergencyPhone: emp.emergencyContact?.phone || '',
            emergencyRelationship: emp.emergencyContact?.relationship || '',
          });
        } else if (deptList?.length > 0) {
          setForm((prev) => ({ ...prev, department: prev.department || deptList[0]._id }));
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load form details'));
        if (isEdit) navigate('/employees');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => {
      active = false;
    };
  }, [id, isEdit, navigate, toast]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.firstName.trim()) nextErrors.firstName = 'First name is required';
    if (!form.lastName.trim()) nextErrors.lastName = 'Last name is required';
    if (!form.email.trim()) {
      nextErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address';
    }

    const digits = form.phone.replace(/\D/g, '');
    if (!form.phone.trim()) {
      nextErrors.phone = 'Phone number is required';
    } else if (!/^[+]?[\d\s()-]{7,20}$/.test(form.phone.trim()) || digits.length < 7 || digits.length > 15) {
      nextErrors.phone = 'Enter a valid phone number (7–15 digits)';
    }

    if (!form.department) nextErrors.department = 'Please select a department';
    if (!form.designation.trim()) nextErrors.designation = 'Designation is required';
    if (!form.joiningDate) nextErrors.joiningDate = 'Joining date is required';

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    const payload = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      fullName: `${form.firstName.trim()} ${form.lastName.trim()}`.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      dateOfBirth: form.dateOfBirth || '',
      gender: form.gender,
      department: form.department,
      designation: form.designation.trim(),
      joiningDate: form.joiningDate,
      employmentType: form.employmentType,
      status: form.status,
      address: form.address.trim(),
      emergencyContact: {
        name: form.emergencyName.trim(),
        phone: form.emergencyPhone.trim(),
        relationship: form.emergencyRelationship.trim(),
      },
    };

    try {
      if (isEdit) {
        const res = await employeeService.update(id, payload);
        toast.success('Employee profile updated successfully');
        navigate(`/employees/${res.data._id}`);
      } else {
        const res = await employeeService.create(payload);
        toast.success(`Employee ${res.data.employeeId} registered successfully`);
        navigate(`/employees/${res.data._id}`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save employee'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState message="Loading employee form..." />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isEdit ? 'Edit Employee' : 'Register Employee'}</h1>
          <p className="page-subtitle">
            {isEdit
              ? `Updating profile for ${form.employeeId}`
              : 'Add a new team member. An ABIS Employee ID will be generated automatically.'}
          </p>
        </div>
        <div className="page-actions">
          <Link to={isEdit ? `/employees/${id}` : '/employees'} className="btn btn-secondary">
            <ArrowLeft size={16} />
            Back
          </Link>
        </div>
      </div>

      {departments.length === 0 && (
        <div
          className="card"
          style={{
            padding: 16,
            marginBottom: 18,
            borderLeft: '4px solid var(--warning)',
            background: 'var(--warning-bg)',
          }}
        >
          <strong>No departments found.</strong> Please{' '}
          <Link to="/departments" style={{ color: 'var(--accent)', textDecoration: 'underline' }}>
            create a department
          </Link>{' '}
          before registering an employee.
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Personal Information</h2>
              <p className="card-subtitle">Core identity and contact details</p>
            </div>
          </div>
          <div className="card-body grid-2">
            <div className="form-group">
              <label className="form-label">
                First Name <span className="req">*</span>
              </label>
              <input
                name="firstName"
                className={`input ${errors.firstName ? 'error' : ''}`}
                value={form.firstName}
                onChange={handleChange}
                placeholder="e.g. Aarav"
              />
              {errors.firstName && <span className="field-error">{errors.firstName}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">
                Last Name <span className="req">*</span>
              </label>
              <input
                name="lastName"
                className={`input ${errors.lastName ? 'error' : ''}`}
                value={form.lastName}
                onChange={handleChange}
                placeholder="e.g. Sharma"
              />
              {errors.lastName && <span className="field-error">{errors.lastName}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">
                Email Address <span className="req">*</span>
              </label>
              <input
                name="email"
                type="email"
                className={`input ${errors.email ? 'error' : ''}`}
                value={form.email}
                onChange={handleChange}
                placeholder="name@company.com"
              />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">
                Phone Number <span className="req">*</span>
              </label>
              <input
                name="phone"
                type="text"
                className={`input ${errors.phone ? 'error' : ''}`}
                value={form.phone}
                onChange={handleChange}
                placeholder="+91 9876543210"
              />
              {errors.phone && <span className="field-error">{errors.phone}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Date of Birth</label>
              <input
                name="dateOfBirth"
                type="date"
                className="input"
                value={form.dateOfBirth}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Gender</label>
              <select name="gender" className="select" value={form.gender} onChange={handleChange}>
                <option value="">Select gender (optional)</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Non-binary">Non-binary</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Professional Information</h2>
              <p className="card-subtitle">Role, department assignment, and employment terms</p>
            </div>
          </div>
          <div className="card-body grid-2">
            <div className="form-group">
              <label className="form-label">Employee ID</label>
              <input
                className="input"
                value={isEdit ? form.employeeId : 'Auto-generated (ABIS-XXXX)'}
                disabled
                readOnly
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Department <span className="req">*</span>
              </label>
              <select
                name="department"
                className={`select ${errors.department ? 'error' : ''}`}
                value={form.department}
                onChange={handleChange}
              >
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </select>
              {errors.department && <span className="field-error">{errors.department}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">
                Designation <span className="req">*</span>
              </label>
              <input
                name="designation"
                className={`input ${errors.designation ? 'error' : ''}`}
                value={form.designation}
                onChange={handleChange}
                placeholder="e.g. Software Engineer"
              />
              {errors.designation && <span className="field-error">{errors.designation}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">
                Joining Date <span className="req">*</span>
              </label>
              <input
                name="joiningDate"
                type="date"
                className={`input ${errors.joiningDate ? 'error' : ''}`}
                value={form.joiningDate}
                onChange={handleChange}
              />
              {errors.joiningDate && <span className="field-error">{errors.joiningDate}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">
                Employment Type <span className="req">*</span>
              </label>
              <select
                name="employmentType"
                className="select"
                value={form.employmentType}
                onChange={handleChange}
              >
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Intern">Intern</option>
                <option value="Contract">Contract</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Employment Status</label>
              <select name="status" className="select" value={form.status} onChange={handleChange}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Additional Information</h2>
              <p className="card-subtitle">Residential address and emergency contact</p>
            </div>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Address</label>
              <textarea
                name="address"
                rows={2}
                className="textarea"
                value={form.address}
                onChange={handleChange}
                placeholder="Street, City, State, Postal Code"
              />
            </div>

            <div className="grid-3">
              <div className="form-group">
                <label className="form-label">Emergency Contact Name</label>
                <input
                  name="emergencyName"
                  className="input"
                  value={form.emergencyName}
                  onChange={handleChange}
                  placeholder="Contact person"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact Phone</label>
                <input
                  name="emergencyPhone"
                  className="input"
                  value={form.emergencyPhone}
                  onChange={handleChange}
                  placeholder="+91 ..."
                />
              </div>
              <div className="form-group">
                <label className="form-label">Relationship</label>
                <input
                  name="emergencyRelationship"
                  className="input"
                  value={form.emergencyRelationship}
                  onChange={handleChange}
                  placeholder="e.g. Spouse, Parent"
                />
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <Link to={isEdit ? `/employees/${id}` : '/employees'} className="btn btn-secondary">
            Cancel
          </Link>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || departments.length === 0}
          >
            <Save size={16} />
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Register Employee'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EmployeeFormPage;
