import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Building2,
  CalendarCheck2,
  CalendarClock,
  FileBarChart2,
  Settings,
  X,
} from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/formatters';

const WORKSPACE_LINKS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/employees', label: 'Employees', icon: Users },
  { to: '/departments', label: 'Departments', icon: Building2 },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck2 },
  { to: '/leaves', label: 'Leave Management', icon: CalendarClock },
  { to: '/reports', label: 'Reports', icon: FileBarChart2 },
];

const SYSTEM_LINKS = [{ to: '/settings', label: 'Settings', icon: Settings }];

const Sidebar = ({ isOpen, onClose }) => {
  const { settings } = useSettings();
  const { user } = useAuth();
  const brandName = settings.organizationName || 'ABIS Workforce';
  const subtitle = settings.organizationSubtitle || 'People Operations';

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}
      <aside className={`erp-sidebar ${isOpen ? 'open' : ''}`}>
        <div className="erp-sidebar-brand">
          <div className="brand-mark">{getInitials(brandName)}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="brand-title">{brandName}</div>
            <div className="brand-subtitle">{subtitle}</div>
          </div>
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="erp-sidebar-nav" aria-label="Primary navigation">
          <div>
            <div className="nav-group-label">Workspace</div>
            <div className="nav-list">
              {WORKSPACE_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                    onClick={onClose}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>

          {user?.role === 'Super Admin' && (
            <div>
              <div className="nav-group-label">System</div>
              <div className="nav-list">
                {SYSTEM_LINKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                      onClick={onClose}
                    >
                      <Icon size={18} />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          )}
        </nav>

        <div className="erp-sidebar-footer">
          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>ABIS ERP Portal</div>
          <div>Workforce Management v1.0</div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
