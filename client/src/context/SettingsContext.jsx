import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { settingService } from '../services/erpServices';

const DEFAULT_SETTINGS = {
  organizationName: 'ABIS Workforce',
  organizationSubtitle: 'People Operations',
  companyEmail: 'hr@abisworkforce.com',
  companyPhone: '+1-555-010-0000',
  timezone: 'Asia/Kolkata',
  workStartTime: '09:30',
  workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  adminName: 'Workspace Administrator',
  adminRole: 'People Operations Admin',
  adminEmail: 'admin@abisworkforce.com',
  notificationsEnabled: true,
  emailAlerts: true,
  defaultPageSize: 10,
};

const SettingsContext = createContext(null);

export const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await settingService.get();
      if (data) {
        setSettings((prev) => ({ ...prev, ...data }));
      }
    } catch {
      // Keep safe defaults if server is temporarily unreachable
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  return (
    <SettingsContext.Provider value={{ settings, setSettings, refreshSettings, loading }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used within SettingsProvider');
  }
  return ctx;
};
