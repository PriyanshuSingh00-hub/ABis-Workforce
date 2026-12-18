import { useCallback, useEffect, useState } from 'react';
import { Download, FileBarChart2, Printer } from 'lucide-react';
import { departmentService, reportService } from '../services/erpServices';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { EmptyState, LoadingState, StatusBadge } from '../components/common/CommonUI';
import { downloadCsv, formatDate } from '../utils/formatters';

const REPORT_TABS = [
  { id: 'employees', label: 'Employee Report' },
  { id: 'departments', label: 'Department Report' },
  { id: 'attendance', label: 'Attendance Report' },
  { id: 'leaves', label: 'Leave Report' },
  { id: 'status', label: 'Employment Status' },
];

const ReportsPage = () => {
  const toast = useToast();
  const [reportType, setReportType] = useState('employees');
  const [departments, setDepartments] = useState([]);
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [report, setReport] = useState({ summary: {}, data: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    departmentService
      .getAll()
      .then((list) => setDepartments(list || []))
      .catch(() => {});
  }, []);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reportService.getReport({
        type: reportType,
        department,
        status,
        startDate,
        endDate,
      });
      setReport({ summary: res.summary || {}, data: res.data || [] });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to generate report'));
    } finally {
      setLoading(false);
    }
  }, [reportType, department, status, startDate, endDate, toast]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleTabChange = (nextType) => {
    setReportType(nextType);
    setStatus('');
  };

  const handleExportCsv = () => {
    const rows = report.data || [];
    if (rows.length === 0) {
      toast.info('No report rows available to export');
      return;
    }

    if (reportType === 'employees' || reportType === 'status') {
      downloadCsv(
        `abis-${reportType}-report.csv`,
        ['Employee ID', 'Full Name', 'Email', 'Phone', 'Department', 'Designation', 'Type', 'Joining Date', 'Status'],
        rows.map((r) => [
          r.employeeId,
          r.fullName,
          r.email,
          r.phone,
          r.department?.name || '',
          r.designation,
          r.employmentType,
          formatDate(r.joiningDate),
          r.status,
        ])
      );
    } else if (reportType === 'departments') {
      downloadCsv(
        'abis-department-report.csv',
        ['Department', 'Head', 'Status', 'Total Employees', 'Active', 'Inactive', 'Created Date'],
        rows.map((r) => [
          r.name,
          r.departmentHead || '',
          r.status || 'Active',
          r.totalEmployees,
          r.activeEmployees,
          r.inactiveEmployees,
          formatDate(r.createdDate),
        ])
      );
    } else if (reportType === 'attendance') {
      downloadCsv(
        'abis-attendance-report.csv',
        ['Date', 'Employee ID', 'Employee Name', 'Department', 'Check-In', 'Check-Out', 'Status', 'Notes'],
        rows.map((r) => [
          formatDate(r.date),
          r.employee?.employeeId || '',
          r.employee?.fullName || '',
          r.employee?.department?.name || '',
          r.checkIn || '',
          r.checkOut || '',
          r.status,
          r.notes || '',
        ])
      );
    } else {
      downloadCsv(
        'abis-leave-report.csv',
        ['Employee ID', 'Employee Name', 'Department', 'Leave Type', 'Start Date', 'End Date', 'Days', 'Status', 'Reason'],
        rows.map((r) => [
          r.employee?.employeeId || '',
          r.employee?.fullName || '',
          r.employee?.department?.name || '',
          r.leaveType,
          formatDate(r.startDate),
          formatDate(r.endDate),
          r.totalDays,
          r.status,
          r.reason,
        ])
      );
    }
    toast.success('CSV report downloaded');
  };

  const statusOptions =
    reportType === 'attendance'
      ? ['Present', 'Late', 'Absent']
      : reportType === 'leaves'
      ? ['Pending', 'Approved', 'Rejected']
      : reportType === 'departments'
      ? []
      : ['Active', 'Inactive'];

  const summaryEntries = Object.entries(report.summary || {}).filter(
    ([, val]) => typeof val === 'number'
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Workforce Reports</h1>
          <p className="page-subtitle">
            Generate printable and exportable reports directly from MongoDB records.
          </p>
        </div>
        <div className="page-actions no-print">
          <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
            <Printer size={16} />
            Print Report
          </button>
          <button type="button" className="btn btn-primary" onClick={handleExportCsv}>
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      {summaryEntries.length > 0 && (
        <div
          className="kpi-grid"
          style={{ gridTemplateColumns: `repeat(${Math.min(summaryEntries.length, 4)}, minmax(0, 1fr))` }}
        >
          {summaryEntries.map(([key, value]) => (
            <div className="kpi-card" key={key}>
              <div>
                <div className="kpi-label" style={{ textTransform: 'capitalize' }}>
                  {key.replace(/([A-Z])/g, ' $1')}
                </div>
                <div className="kpi-value">{value}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <div className="toolbar no-print">
          <div className="tabs">
            {REPORT_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`tab-btn ${reportType === tab.id ? 'active' : ''}`}
                onClick={() => handleTabChange(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="toolbar-group">
            <select
              className="select"
              style={{ width: 170 }}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              aria-label="Filter report by department"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </select>

            {statusOptions.length > 0 && (
              <select
                className="select"
                style={{ width: 145 }}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                aria-label="Filter report by status"
              >
                <option value="">All Statuses</option>
                {statusOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            )}

            {reportType !== 'departments' && (
              <>
                <input
                  type="date"
                  className="input"
                  style={{ width: 145 }}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  aria-label="Report start date"
                />
                <input
                  type="date"
                  className="input"
                  style={{ width: 145 }}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  aria-label="Report end date"
                />
              </>
            )}
          </div>
        </div>

        {loading ? (
          <LoadingState message="Compiling report..." />
        ) : report.data.length === 0 ? (
          <EmptyState
            icon={FileBarChart2}
            title="No records match this report"
            description="Adjust the date or department filters to view matching workforce records."
          />
        ) : (
          <div className="table-wrap">
            {(reportType === 'employees' || reportType === 'status') && (
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Employee ID</th>
                    <th>Name</th>
                    <th>Department</th>
                    <th>Designation</th>
                    <th>Employment Type</th>
                    <th>Joining Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {report.data.map((row) => (
                    <tr key={row._id}>
                      <td style={{ fontWeight: 600 }}>{row.employeeId}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{row.fullName}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{row.email}</div>
                      </td>
                      <td>{row.department?.name || '—'}</td>
                      <td>{row.designation}</td>
                      <td>
                        <StatusBadge status={row.employmentType} />
                      </td>
                      <td>{formatDate(row.joiningDate)}</td>
                      <td>
                        <StatusBadge status={row.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {reportType === 'departments' && (
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Department</th>
                    <th>Department Head</th>
                    <th>Total Employees</th>
                    <th>Active</th>
                    <th>Inactive</th>
                    <th>Status</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {report.data.map((row) => (
                    <tr key={row._id}>
                      <td style={{ fontWeight: 600 }}>{row.name}</td>
                      <td>{row.departmentHead || '—'}</td>
                      <td>
                        <strong>{row.totalEmployees}</strong>
                      </td>
                      <td>{row.activeEmployees}</td>
                      <td>{row.inactiveEmployees}</td>
                      <td>
                        <StatusBadge status={row.status || 'Active'} />
                      </td>
                      <td>{formatDate(row.createdDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {reportType === 'attendance' && (
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Check-In</th>
                    <th>Check-Out</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {report.data.map((row) => (
                    <tr key={row._id}>
                      <td>{formatDate(row.date)}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{row.employee?.fullName || '—'}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {row.employee?.employeeId || ''}
                        </div>
                      </td>
                      <td>{row.employee?.department?.name || '—'}</td>
                      <td>{row.checkIn || '—'}</td>
                      <td>{row.checkOut || '—'}</td>
                      <td>
                        <StatusBadge status={row.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {reportType === 'leaves' && (
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Leave Type</th>
                    <th>Period</th>
                    <th>Days</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {report.data.map((row) => (
                    <tr key={row._id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{row.employee?.fullName || '—'}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {row.employee?.employeeId || ''}
                        </div>
                      </td>
                      <td>{row.employee?.department?.name || '—'}</td>
                      <td>{row.leaveType}</td>
                      <td>
                        {formatDate(row.startDate)} – {formatDate(row.endDate)}
                      </td>
                      <td>{row.totalDays}d</td>
                      <td>
                        <StatusBadge status={row.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportsPage;
