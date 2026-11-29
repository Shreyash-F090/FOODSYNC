import { useEffect, useState } from 'react';
import appConfig from '../config/appConfig';

const DEFAULT_SETTINGS = {
  compactTables: false,
  sidebarCollapsedDefault: false,
  notifySurplus: true,
  notifyVerification: true,
  notifyAllocation: true,
  notifyCollection: true,
  defaultUnit: 'kg',
};

export function useSettings() {
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(appConfig.storageKeys.settings);
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(appConfig.storageKeys.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  const updateSetting = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  return { settings, updateSetting };
}
