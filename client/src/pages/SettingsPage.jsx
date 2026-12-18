import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { settingService } from '../services/erpServices';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useSettings } from '../context/SettingsContext';
import { LoadingState } from '../components/common/CommonUI';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const SettingsPage = () => {
  const toast = useToast();
  const { settings, setSettings, loading } = useSettings();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const toggleWorkingDay = (day) => {
    setForm((prev) => {
      const exists = prev.workingDays?.includes(day);
      const nextDays = exists
        ? prev.workingDays.filter((d) => d !== day)
        : [...(prev.workingDays || []), day];
      return { ...prev, workingDays: nextDays };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await settingService.update({
        organizationName: form.organizationName,
        organizationSubtitle: form.organizationSubtitle,
        companyEmail: form.companyEmail,
        companyPhone: form.companyPhone,
        timezone: form.timezone,
        workStartTime: form.workStartTime,
        workingDays: form.workingDays,
        adminName: form.adminName,
        adminRole: form.adminRole,
        adminEmail: form.adminEmail,
        notificationsEnabled: form.notificationsEnabled,
        emailAlerts: form.emailAlerts,
        defaultPageSize: Number(form.defaultPageSize) || 10,
      });
      setSettings(res.data);
      toast.success('Workspace settings saved');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save settings'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingState message="Loading settings..." />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">System Settings</h1>
          <p className="page-subtitle">
            Manage organization details, administrator profile, and portal configuration.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Organization Information</h2>
              <p className="card-subtitle">Displayed in the application shell and reports</p>
            </div>
          </div>
          <div className="card-body grid-2">
            <div className="form-group">
              <label className="form-label">Organization Name</label>
              <input
                className="input"
                value={form.organizationName || ''}
                onChange={(e) => setForm((p) => ({ ...p, organizationName: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Workspace Subtitle</label>
              <input
                className="input"
                value={form.organizationSubtitle || ''}
                onChange={(e) => setForm((p) => ({ ...p, organizationSubtitle: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">HR Contact Email</label>
              <input
                type="email"
                className="input"
                value={form.companyEmail || ''}
                onChange={(e) => setForm((p) => ({ ...p, companyEmail: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">HR Contact Phone</label>
              <input
                className="input"
                value={form.companyPhone || ''}
                onChange={(e) => setForm((p) => ({ ...p, companyPhone: e.target.value }))}
              />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Administrator Profile</h2>
              <p className="card-subtitle">Shown in the top navigation bar and leave review logs</p>
            </div>
          </div>
          <div className="card-body grid-3">
            <div className="form-group">
              <label className="form-label">Display Name</label>
              <input
                className="input"
                value={form.adminName || ''}
                onChange={(e) => setForm((p) => ({ ...p, adminName: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Role / Designation</label>
              <input
                className="input"
                value={form.adminRole || ''}
                onChange={(e) => setForm((p) => ({ ...p, adminRole: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Admin Email</label>
              <input
                type="email"
                className="input"
                value={form.adminEmail || ''}
                onChange={(e) => setForm((p) => ({ ...p, adminEmail: e.target.value }))}
              />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Account Preferences & Application Configuration</h2>
              <p className="card-subtitle">Working schedule, pagination defaults, and alerts</p>
            </div>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="grid-3">
              <div className="form-group">
                <label className="form-label">Timezone</label>
                <select
                  className="select"
                  value={form.timezone || 'Asia/Kolkata'}
                  onChange={(e) => setForm((p) => ({ ...p, timezone: e.target.value }))}
                >
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">America/New_York (EST)</option>
                  <option value="Europe/London">Europe/London (GMT)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Standard Shift Start</label>
                <input
                  type="time"
                  className="input"
                  value={form.workStartTime || '09:30'}
                  onChange={(e) => setForm((p) => ({ ...p, workStartTime: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Default Table Page Size</label>
                <select
                  className="select"
                  value={form.defaultPageSize || 10}
                  onChange={(e) => setForm((p) => ({ ...p, defaultPageSize: Number(e.target.value) }))}
                >
                  <option value={5}>5 rows</option>
                  <option value={10}>10 rows</option>
                  <option value={20}>20 rows</option>
                  <option value={50}>50 rows</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Working Days</label>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {WEEKDAYS.map((day) => {
                  const active = (form.workingDays || []).includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => toggleWorkingDay(day)}
                    >
                      {day.slice(0, 3)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', paddingTop: 4 }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={Boolean(form.notificationsEnabled)}
                  onChange={(e) => setForm((p) => ({ ...p, notificationsEnabled: e.target.checked }))}
                />
                <span>Show pending leave badge in top bar</span>
              </label>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={Boolean(form.emailAlerts)}
                  onChange={(e) => setForm((p) => ({ ...p, emailAlerts: e.target.checked }))}
                />
                <span>Enable leave & attendance summary alerts</span>
              </label>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} />
            {saving ? 'Saving Settings...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default SettingsPage;
