import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { RotateCcw, Save } from 'lucide-react';
import appConfig from '../../config/appConfig';
import { ROLE_LABELS } from '../../utils/constants';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useSettings } from '../../hooks/useSettings';
import { resetMockState } from '../../services/mock/mockStore';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

export function SettingsPage() {
  const { user, updateProfile } = useAuth();
  const { settings, updateSetting } = useSettings();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [displayName, setDisplayName] = useState(user?.name || '');
  const [orgName, setOrgName] = useState(user?.organisationName || '');

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateProfile({ name: displayName, organisationName: orgName });
    toast.success('Profile and organisation display details updated.');
  };

  const handleResetDemo = () => {
    resetMockState();
    queryClient.invalidateQueries();
    toast.info('Synthetic demo dataset has been reset to defaults.');
  };

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Manage profile details, frontend display preferences, notification triggers, and data mode diagnostics."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card title="User Profile & Organisation Context">
          <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
            <div>
              <label className="block font-medium mb-1">Full Name</label>
              <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="input-base" />
            </div>
            <div>
              <label className="block font-medium mb-1">Email (read-only)</label>
              <input value={user?.email || ''} disabled className="input-base" />
            </div>
            <div>
              <label className="block font-medium mb-1">Organisation</label>
              <input value={orgName} onChange={(e) => setOrgName(e.target.value)} className="input-base" />
            </div>
            <div className="flex items-center justify-between pt-2">
              <span className="text-ink-secondary">
                Assigned Role: <Badge tone="primary">{ROLE_LABELS[user?.role] || user?.role}</Badge>
              </span>
              <Button type="submit" size="sm">
                <Save className="h-3.5 w-3.5" /> Save Profile
              </Button>
            </div>
          </form>
        </Card>

        <Card title="Notification & Display Preferences">
          <div className="space-y-3 text-xs">
            {[
              { key: 'notifySurplus', label: 'Alert on new surplus food submissions' },
              { key: 'notifyVerification', label: 'Alert on verification approvals & rejections' },
              { key: 'notifyAllocation', label: 'Alert on new allocation recommendations' },
              { key: 'notifyCollection', label: 'Alert on upcoming collection deadlines' },
              { key: 'compactTables', label: 'Use compact density in data tables' },
            ].map((item) => (
              <label key={item.key} className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5 cursor-pointer hover:bg-background">
                <span className="text-ink-primary font-medium">{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings[item.key])}
                  onChange={(e) => {
                    updateSetting(item.key, e.target.checked);
                    toast.info('Preference saved.');
                  }}
                  className="rounded border-border text-primary"
                />
              </label>
            ))}
          </div>
        </Card>

        <Card title="Data Mode & Backend Integration Status" className="lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
            <div className="space-y-1.5">
              <p>
                Active Runtime Mode:{' '}
                <Badge tone={appConfig.isMockMode ? 'accent' : 'success'}>
                  {appConfig.mode.toUpperCase()} MODE
                </Badge>
              </p>
              <p className="text-ink-secondary">
                Configured API Base URL: <code className="font-mono text-ink-primary">{appConfig.apiUrl}</code>
              </p>
              <p className="text-ink-secondary">
                Switch modes by setting <code className="font-mono">VITE_APP_MODE=api</code> in your environment configuration.
              </p>
            </div>
            {appConfig.isMockMode && (
              <Button variant="secondary" size="sm" onClick={handleResetDemo}>
                <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
