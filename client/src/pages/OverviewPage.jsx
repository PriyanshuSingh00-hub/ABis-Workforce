import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  Building2,
  CalendarOff,
  UserPlus,
  ArrowRight,
  CalendarCheck2,
  CalendarClock,
} from 'lucide-react';
import { dashboardService } from '../services/erpServices';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { StatCard, StatusBadge, LoadingState, EmptyState } from '../components/common/CommonUI';
import { DepartmentBarChart, DonutBreakdownChart } from '../components/charts/DashboardCharts';
import { formatDate } from '../utils/formatters';

const OverviewPage = () => {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const overview = await dashboardService.getOverview();
      setData(overview);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load dashboard overview'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  if (loading) {
    return <LoadingState message="Loading workforce overview..." />;
  }

  if (!data) {
    return (
      <EmptyState
        icon={Users}
        title="Unable to load dashboard"
        description="Please verify the backend server and MongoDB connection are running."
        action={
          <button type="button" className="btn btn-primary" onClick={fetchOverview}>
            Retry
          </button>
        }
      />
    );
  }

  const {
    stats,
    recentEmployees,
    departmentDistribution,
    employmentTypeBreakdown,
    attendanceSummary,
    leaveSummary,
    pendingLeaves,
  } = data;

  const statusSegments = [
    { label: 'Active', value: stats.activeEmployees, color: '#059669' },
    { label: 'Inactive', value: stats.inactiveEmployees, color: '#94a3b8' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Workforce Overview</h1>
          <p className="page-subtitle">
            Real-time headcount, department distribution, attendance, and leave operations.
          </p>
        </div>
        <div className="page-actions">
          <Link to="/departments" className="btn btn-secondary">
            <Building2 size={16} />
            Departments
          </Link>
          <Link to="/employees/new" className="btn btn-primary">
            <UserPlus size={16} />
            Register Employee
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <StatCard
          label="Total Employees"
          value={stats.totalEmployees}
          hint={`${stats.inactiveEmployees} inactive record(s)`}
          icon={Users}
          tone="blue"
        />
        <StatCard
          label="Active Employees"
          value={stats.activeEmployees}
          hint={
            stats.totalEmployees > 0
              ? `${Math.round((stats.activeEmployees / stats.totalEmployees) * 100)}% of workforce`
              : 'No employees registered yet'
          }
          icon={UserCheck}
          tone="green"
        />
        <StatCard
          label="Total Departments"
          value={stats.totalDepartments}
          hint="Active organizational units"
          icon={Building2}
          tone="sky"
        />
        <StatCard
          label="Currently on Leave"
          value={stats.employeesOnLeave}
          hint={`${leaveSummary.pending} pending request(s)`}
          icon={CalendarOff}
          tone="amber"
        />
      </div>

      {/* Charts Row */}
      <div className="dashboard-grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Department-wise Distribution</h2>
              <p className="card-subtitle">Employee allocation across departments</p>
            </div>
            <Link to="/departments" className="btn btn-ghost btn-sm">
              Manage <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card-body">
            <DepartmentBarChart departments={departmentDistribution} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Workforce Status & Type</h2>
              <p className="card-subtitle">Active vs. inactive and employment categories</p>
            </div>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <DonutBreakdownChart
              segments={statusSegments}
              centerLabel="Employees"
              centerValue={stats.totalEmployees}
            />
            <div
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: 14,
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 10,
              }}
            >
              {employmentTypeBreakdown.map((item) => (
                <div
                  key={item.type}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-page)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 12.5,
                  }}
                >
                  <span style={{ color: 'var(--text-secondary)' }}>{item.type}</span>
                  <strong style={{ color: 'var(--text-primary)' }}>{item.count}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Attendance & Leave Summary + Recent Registrations */}
      <div className="dashboard-grid-2" style={{ marginBottom: 0 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent Employee Registrations</h2>
              <p className="card-subtitle">Latest members added to the directory</p>
            </div>
            <Link to="/employees" className="btn btn-ghost btn-sm">
              View All <ArrowRight size={14} />
            </Link>
          </div>
          {recentEmployees.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No employees yet"
              description="Register your first employee to populate the directory."
              action={
                <Link to="/employees/new" className="btn btn-primary btn-sm">
                  Register Employee
                </Link>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Joined</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentEmployees.map((emp) => (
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
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {emp.designation}
                        </div>
                      </td>
                      <td>{emp.department?.name || '—'}</td>
                      <td>{formatDate(emp.joiningDate)}</td>
                      <td>
                        <StatusBadge status={emp.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CalendarCheck2 size={18} color="#2563eb" />
                <div>
                  <h2 className="card-title">Attendance Summary</h2>
                  <p className="card-subtitle">Today vs. overall recorded logs</p>
                </div>
              </div>
              <Link to="/attendance" className="btn btn-ghost btn-sm">
                Open <ArrowRight size={14} />
              </Link>
            </div>
            <div className="card-body">
              <div className="grid-3" style={{ gap: 10 }}>
                <div style={{ padding: 12, borderRadius: 10, background: 'var(--success-bg)' }}>
                  <div style={{ fontSize: 12, color: 'var(--success)', fontWeight: 600 }}>Present (Today)</div>
                  <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>
                    {attendanceSummary.today.present}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    Overall: {attendanceSummary.overall.present}
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: 'var(--warning-bg)' }}>
                  <div style={{ fontSize: 12, color: 'var(--warning)', fontWeight: 600 }}>Late (Today)</div>
                  <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>
                    {attendanceSummary.today.late}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    Overall: {attendanceSummary.overall.late}
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: 'var(--danger-bg)' }}>
                  <div style={{ fontSize: 12, color: 'var(--danger)', fontWeight: 600 }}>Absent (Today)</div>
                  <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>
                    {attendanceSummary.today.absent}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    Overall: {attendanceSummary.overall.absent}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CalendarClock size={18} color="#d97706" />
                <div>
                  <h2 className="card-title">Leave Request Summary</h2>
                  <p className="card-subtitle">
                    {leaveSummary.pending} pending • {leaveSummary.approved} approved • {leaveSummary.rejected} rejected
                  </p>
                </div>
              </div>
              <Link to="/leaves" className="btn btn-ghost btn-sm">
                Review <ArrowRight size={14} />
              </Link>
            </div>
            <div className="card-body">
              {pendingLeaves.length === 0 ? (
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  No pending leave requests awaiting approval.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {pendingLeaves.map((leave) => (
                    <div
                      key={leave._id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 12px',
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                        gap: 10,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>
                          {leave.employee?.fullName || 'Employee'}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {leave.leaveType} • {formatDate(leave.startDate)} – {formatDate(leave.endDate)}
                        </div>
                      </div>
                      <StatusBadge status={leave.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OverviewPage;
