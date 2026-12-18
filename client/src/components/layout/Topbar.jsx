import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronRight, LogOut, Menu, Search } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { leaveService } from '../../services/erpServices';
import { formatDate, getInitials } from '../../utils/formatters';

const ROUTE_BREADCRUMBS = [
  { match: /^\/$/, crumbs: ['Workspace', 'Overview'] },
  { match: /^\/employees\/new$/, crumbs: ['Workspace', 'Employees', 'Register Employee'] },
  { match: /^\/employees\/[^/]+\/edit$/, crumbs: ['Workspace', 'Employees', 'Edit Employee'] },
  { match: /^\/employees\/[^/]+$/, crumbs: ['Workspace', 'Employees', 'Employee Profile'] },
  { match: /^\/employees$/, crumbs: ['Workspace', 'Employees'] },
  { match: /^\/departments$/, crumbs: ['Workspace', 'Departments'] },
  { match: /^\/attendance$/, crumbs: ['Workspace', 'Attendance'] },
  { match: /^\/leaves$/, crumbs: ['Workspace', 'Leave Management'] },
  { match: /^\/reports$/, crumbs: ['Workspace', 'Reports'] },
  { match: /^\/settings$/, crumbs: ['System', 'Settings'] },
];

const Topbar = ({ onOpenSidebar }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { settings } = useSettings();
  const { user, logout } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const notifRef = useRef(null);

  const matched = ROUTE_BREADCRUMBS.find((r) => r.match.test(location.pathname));
  const crumbs = matched ? matched.crumbs : ['Workspace', 'Portal'];

  useEffect(() => {
    let active = true;
    const loadNotifications = async () => {
      try {
        const res = await leaveService.getAll({ status: 'Pending', limit: 5 });
        if (active) {
          setPendingLeaves(res.data || []);
        }
      } catch {
        // Ignore silent background notification fetch errors
      }
    };
    loadNotifications();
    return () => {
      active = false;
    };
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    navigate(trimmed ? `/employees?search=${encodeURIComponent(trimmed)}` : '/employees');
  };

  const adminName = user?.name || settings.adminName || 'Workspace Administrator';
  const adminRole = user?.role || settings.adminRole || 'People Operations Admin';

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="erp-topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>

        <nav className="breadcrumbs" aria-label="Breadcrumb">
          {crumbs.map((crumb, idx) => {
            const isLast = idx === crumbs.length - 1;
            return (
              <span key={crumb} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {idx > 0 && <ChevronRight size={14} color="#94a3b8" />}
                <span className={isLast ? 'crumb-current' : ''}>{crumb}</span>
              </span>
            );
          })}
        </nav>
      </div>

      <div className="topbar-right">
        <form className="global-search-form" onSubmit={handleGlobalSearch}>
          <Search size={15} />
          <input
            type="search"
            className="global-search-input"
            placeholder="Search employees by name, ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Global employee search"
          />
        </form>

        <div className="notif-wrapper" ref={notifRef}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Pending notifications"
          >
            <Bell size={17} />
            {settings.notificationsEnabled !== false && pendingLeaves.length > 0 && (
              <span className="notif-badge">{pendingLeaves.length}</span>
            )}
          </button>

          {notifOpen && (
            <div className="notif-dropdown">
              <div className="notif-dropdown-header">
                <span>Notifications</span>
                <Link
                  to="/leaves"
                  onClick={() => setNotifOpen(false)}
                  style={{ color: 'var(--accent)', fontSize: 12 }}
                >
                  View Leaves
                </Link>
              </div>
              <div className="notif-dropdown-list">
                {pendingLeaves.length === 0 ? (
                  <div style={{ padding: '18px 14px', fontSize: 13, color: 'var(--text-secondary)', textAlign: 'center' }}>
                    No pending leave requests right now.
                  </div>
                ) : (
                  pendingLeaves.map((item) => (
                    <Link
                      key={item._id}
                      to="/leaves"
                      className="notif-item"
                      onClick={() => setNotifOpen(false)}
                    >
                      <div style={{ fontWeight: 600, fontSize: 12.5, color: 'var(--text-primary)' }}>
                        {item.employee?.fullName || 'Employee'} • {item.leaveType}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                        {formatDate(item.startDate)} – {formatDate(item.endDate)} ({item.totalDays}d)
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="user-actions">
          {user?.role === 'Super Admin' ? (
            <Link to="/settings" className="user-pill" title="Account & Organization Settings">
              <div className="user-avatar">{getInitials(adminName)}</div>
              <div className="user-meta">
                <div className="user-name">{adminName}</div>
                <div className="user-role">{adminRole}</div>
              </div>
            </Link>
          ) : (
            <div className="user-pill" title="Current account">
              <div className="user-avatar">{getInitials(adminName)}</div>
              <div className="user-meta">
                <div className="user-name">{adminName}</div>
                <div className="user-role">{adminRole}</div>
              </div>
            </div>
          )}
          <button type="button" className="icon-btn" onClick={handleLogout} title="Log out" aria-label="Log out">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Topbar;
