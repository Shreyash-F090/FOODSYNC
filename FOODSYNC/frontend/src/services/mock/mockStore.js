import appConfig from '../../config/appConfig';
import { MOCK_ORGANISATIONS, MOCK_USERS } from '../../data/mock/mockUsers';
import { MOCK_EVENTS, MOCK_FORECAST_EVALUATIONS } from '../../data/mock/mockEvents';
import { MOCK_INGREDIENTS } from '../../data/mock/mockIngredients';
import { MOCK_SURPLUS } from '../../data/mock/mockSurplus';
import { MOCK_DEMANDS } from '../../data/mock/mockDemand';
import {
  MOCK_ALLOCATIONS,
  MOCK_COLLECTIONS,
  MOCK_DISTRIBUTIONS,
  MOCK_NOTIFICATIONS,
} from '../../data/mock/mockAllocations';
import { MOCK_SAVED_SIMULATIONS } from '../../data/mock/mockSimulation';
import { MOCK_MONTHLY_TRENDS } from '../../data/mock/mockAnalytics';

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function createInitialState() {
  return {
    users: deepClone(MOCK_USERS),
    organisations: deepClone(MOCK_ORGANISATIONS),
    events: deepClone(MOCK_EVENTS),
    forecastEvaluations: deepClone(MOCK_FORECAST_EVALUATIONS),
    ingredients: deepClone(MOCK_INGREDIENTS),
    surplus: deepClone(MOCK_SURPLUS),
    demands: deepClone(MOCK_DEMANDS),
    allocations: deepClone(MOCK_ALLOCATIONS),
    collections: deepClone(MOCK_COLLECTIONS),
    distributions: deepClone(MOCK_DISTRIBUTIONS),
    simulations: deepClone(MOCK_SAVED_SIMULATIONS),
    notifications: deepClone(MOCK_NOTIFICATIONS),
    monthlyTrends: deepClone(MOCK_MONTHLY_TRENDS),
  };
}

let memoryState = null;

export function getMockState() {
  if (memoryState) return memoryState;
  try {
    const saved = localStorage.getItem(appConfig.storageKeys.mockDb);
    if (saved) {
      memoryState = JSON.parse(saved);
      return memoryState;
    }
  } catch {
    // Fall back to clean memory state (e.g., private browsing or test env)
  }
  memoryState = createInitialState();
  return memoryState;
}

export function saveMockState(nextState) {
  memoryState = nextState;
  try {
    localStorage.setItem(appConfig.storageKeys.mockDb, JSON.stringify(nextState));
  } catch {
    // Ignore quota/test storage issues
  }
  return memoryState;
}

export function resetMockState() {
  memoryState = createInitialState();
  try {
    localStorage.removeItem(appConfig.storageKeys.mockDb);
  } catch {
    // Ignore
  }
  return memoryState;
}

export function mockDelay(ms = appConfig.mockDelayMs) {
  if (import.meta.env.MODE === 'test') return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function ok(data, message = 'Operation completed successfully') {
  return { success: true, data: deepClone(data), message };
}

export function fail(message = 'Operation failed', errors = []) {
  return Promise.reject({ success: false, message, errors });
}

export function nextId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 900 + 100)}`;
}

export function pushNotification(state, { type, title, message, link }) {
  state.notifications.unshift({
    id: nextId('not'),
    type,
    title,
    message,
    link,
    read: false,
    createdAt: new Date().toISOString(),
  });
}
