export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    ME: '/auth/me',
    LOGOUT: '/auth/logout',
  },
  EVENTS: '/events',
  PREPARATION: {
    FORECAST: '/preparation/forecast',
    EVALUATIONS: '/preparation/evaluations',
    FEEDBACK: '/preparation/feedback',
  },
  INGREDIENTS: '/ingredients',
  SURPLUS: '/surplus',
  DEMAND: '/demand',
  VERIFICATION: {
    PENDING: '/verification/pending',
    HISTORY: '/verification/history',
    DECISION: (id) => `/verification/${id}/decision`,
  },
  ALLOCATIONS: {
    BASE: '/allocations',
    RECOMMENDATIONS: '/allocations/recommendations',
    STATUS: (id) => `/allocations/${id}/status`,
  },
  COLLECTIONS: {
    BASE: '/collections',
    STATUS: (id) => `/collections/${id}/status`,
  },
  DISTRIBUTIONS: {
    BASE: '/distributions',
    CONFIRM: (id) => `/distributions/${id}/confirm`,
  },
  SIMULATIONS: {
    BASE: '/simulations',
    RUN: '/simulations/run',
  },
  ANALYTICS: '/analytics/overview',
  NOTIFICATIONS: {
    BASE: '/notifications',
    READ: (id) => `/notifications/${id}/read`,
    READ_ALL: '/notifications/read-all',
  },
  USERS: '/users',
  ORGANISATIONS: '/organisations',
  UPLOADS: '/uploads',
};
