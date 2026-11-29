import axios from 'axios';
import appConfig from '../../config/appConfig';

export const apiClient = axios.create({
  baseURL: appConfig.apiUrl,
  timeout: appConfig.apiTimeout,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    try {
      const raw = sessionStorage.getItem(appConfig.storageKeys.auth);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.token) {
          config.headers.Authorization = `Bearer ${parsed.token}`;
        }
      }
    } catch {
      // Ignore storage read errors safely
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => {
    const payload = response.data;
    if (payload && typeof payload === 'object' && 'success' in payload) {
      return payload;
    }
    return {
      success: true,
      data: payload,
      message: 'Operation completed successfully',
    };
  },
  (error) => {
    const status = error.response?.status;
    const serverMsg = error.response?.data?.message;
    const errors = error.response?.data?.errors || [];

    const normalized = {
      success: false,
      status: status || 0,
      message:
        serverMsg ||
        (error.code === 'ECONNABORTED'
          ? 'Request timed out. Verify backend connectivity.'
          : 'Unable to communicate with the API server.'),
      errors,
    };
    return Promise.reject(normalized);
  }
);

export default apiClient;
