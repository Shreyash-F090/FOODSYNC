import appConfig from '../config/appConfig';
import apiClient from './api/apiClient';
import { ENDPOINTS } from './api/endpoints';
import { fail, getMockState, mockDelay, nextId, ok, saveMockState } from './mock/mockStore';

export const authService = {
  async login({ email, password }) {
    if (appConfig.isApiMode) {
      return apiClient.post(ENDPOINTS.AUTH.LOGIN, { email, password });
    }
    await mockDelay();
    const state = getMockState();
    const user = state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || (user.passwordDemo && password !== user.passwordDemo && password.length < 6)) {
      return fail('Invalid email or password. Use one of the demo accounts listed below.');
    }
    if (user.status !== 'Active') {
      return fail('This account is currently suspended. Contact an administrator.');
    }
    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      organisationId: user.organisationId,
      organisationName: user.organisationName,
    };
    return ok(
      { user: safeUser, token: `mock-jwt-token-${user.id}` },
      'Signed in using Mock Mode'
    );
  },

  async register(payload) {
    if (appConfig.isApiMode) {
      return apiClient.post(ENDPOINTS.AUTH.REGISTER, payload);
    }
    await mockDelay();
    const state = getMockState();
    const exists = state.users.some((u) => u.email.toLowerCase() === payload.email.toLowerCase());
    if (exists) return fail('An account with this email already exists.');

    const newOrgId = nextId('org');
    state.organisations.push({
      id: newOrgId,
      name: payload.organisationName,
      type: payload.role === 'DONOR' ? 'Food Provider' : payload.role === 'RECIPIENT' ? 'NGO' : 'Research & Governance',
      city: 'Mumbai',
      address: 'Registered via Frontend Demo',
      contactEmail: payload.email,
      phone: '—',
      capacityKg: 150,
      status: 'Active',
      createdAt: new Date().toISOString(),
    });

    const newUser = {
      id: nextId('usr'),
      name: payload.name,
      email: payload.email,
      passwordDemo: payload.password,
      role: payload.role,
      organisationId: newOrgId,
      organisationName: payload.organisationName,
      status: 'Active',
      lastLogin: new Date().toISOString(),
    };
    state.users.push(newUser);
    saveMockState(state);

    const safeUser = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      organisationId: newUser.organisationId,
      organisationName: newUser.organisationName,
    };
    return ok({ user: safeUser, token: `mock-jwt-token-${newUser.id}` }, 'Account created in Mock Mode');
  },

  async forgotPassword({ email }) {
    if (appConfig.isApiMode) {
      return apiClient.post(ENDPOINTS.AUTH.FORGOT_PASSWORD, { email });
    }
    await mockDelay();
    return ok(
      { resetTokenPreview: 'DEMO-RESET-4821' },
      'Password reset instructions simulated in Mock Mode.'
    );
  },

  async resetPassword(payload) {
    if (appConfig.isApiMode) {
      return apiClient.post(ENDPOINTS.AUTH.RESET_PASSWORD, payload);
    }
    await mockDelay();
    return ok({ updated: true }, 'Password updated in Mock Mode. You may now sign in.');
  },
};
