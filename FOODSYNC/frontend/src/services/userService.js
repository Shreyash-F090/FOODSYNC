import appConfig from '../config/appConfig';
import apiClient from './api/apiClient';
import { ENDPOINTS } from './api/endpoints';
import { fail, getMockState, mockDelay, nextId, ok, saveMockState } from './mock/mockStore';

export const userService = {
  async getUsers() {
    if (appConfig.isApiMode) return apiClient.get(ENDPOINTS.USERS);
    await mockDelay();
    return ok(
      getMockState().users.map(({ passwordDemo, ...safe }) => safe)
    );
  },

  async getOrganisations() {
    if (appConfig.isApiMode) return apiClient.get(ENDPOINTS.ORGANISATIONS);
    await mockDelay();
    return ok(getMockState().organisations);
  },

  async updateUser(id, updates) {
    if (appConfig.isApiMode) return apiClient.patch(`${ENDPOINTS.USERS}/${id}`, updates);
    await mockDelay();
    const state = getMockState();
    const idx = state.users.findIndex((u) => u.id === id);
    if (idx === -1) return fail('User not found');
    state.users[idx] = { ...state.users[idx], ...updates };
    saveMockState(state);
    const { passwordDemo, ...safe } = state.users[idx];
    return ok(safe, 'User record updated');
  },

  async createOrganisation(data) {
    if (appConfig.isApiMode) return apiClient.post(ENDPOINTS.ORGANISATIONS, data);
    await mockDelay();
    const state = getMockState();
    const created = {
      id: nextId('org'),
      status: 'Active',
      createdAt: new Date().toISOString(),
      ...data,
    };
    state.organisations.unshift(created);
    saveMockState(state);
    return ok(created, 'Organisation registered');
  },
};
