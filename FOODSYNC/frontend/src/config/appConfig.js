const mode = (import.meta.env.VITE_APP_MODE || 'mock').toLowerCase();

export const appConfig = {
  appName: import.meta.env.VITE_APP_NAME || 'Intelligent Food Resource Management System',
  shortName: 'IFRMS',
  mode: mode === 'api' ? 'api' : 'mock',
  isMockMode: mode !== 'api',
  isApiMode: mode === 'api',
  apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
  apiTimeout: Number(import.meta.env.VITE_API_TIMEOUT) || 15000,
  mockDelayMs: 140,
  storageKeys: {
    auth: 'ifrms_auth_session_v1',
    mockDb: 'ifrms_mock_state_v1',
    settings: 'ifrms_ui_settings_v1',
  },
};

export default appConfig;
