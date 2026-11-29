import appConfig from '../config/appConfig';
import apiClient from './api/apiClient';
import { ENDPOINTS } from './api/endpoints';
import { fail, getMockState, mockDelay, nextId, ok, pushNotification, saveMockState } from './mock/mockStore';

export const demandService = {
  async getDemands() {
    if (appConfig.isApiMode) return apiClient.get(ENDPOINTS.DEMAND);
    await mockDelay();
    return ok(getMockState().demands);
  },

  async createDemand(data) {
    if (appConfig.isApiMode) return apiClient.post(ENDPOINTS.DEMAND, data);
    await mockDelay();
    const state = getMockState();
    const created = {
      id: nextId('dem'),
      recipientOrgId: data.recipientOrgId || 'org-3',
      recipientName: data.recipientName || 'Annapurna Community Kitchen Trust',
      fulfilledQuantity: 0,
      estimatedDistanceKm: data.estimatedDistanceKm || 5.2,
      status: data.status || 'Active',
      createdAt: new Date().toISOString(),
      ...data,
    };
    state.demands.unshift(created);
    pushNotification(state, {
      type: 'New recipient demand',
      title: `New ${created.urgency} urgency demand`,
      message: `${created.recipientName} requested ${created.requiredQuantity} ${created.unit} (${created.foodCategory}).`,
      link: '/allocation',
    });
    saveMockState(state);
    return ok(created, 'Recipient demand submitted');
  },

  async updateDemand(id, data) {
    if (appConfig.isApiMode) return apiClient.put(`${ENDPOINTS.DEMAND}/${id}`, data);
    await mockDelay();
    const state = getMockState();
    const idx = state.demands.findIndex((d) => d.id === id);
    if (idx === -1) return fail('Demand record not found');
    state.demands[idx] = { ...state.demands[idx], ...data };
    saveMockState(state);
    return ok(state.demands[idx], 'Demand updated');
  },

  async cancelDemand(id) {
    return this.updateDemand(id, { status: 'Cancelled' });
  },
};
