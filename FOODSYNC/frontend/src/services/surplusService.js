import appConfig from '../config/appConfig';
import apiClient from './api/apiClient';
import { ENDPOINTS } from './api/endpoints';
import { fail, getMockState, mockDelay, nextId, ok, pushNotification, saveMockState } from './mock/mockStore';

export const surplusService = {
  async getSurplusReports() {
    if (appConfig.isApiMode) return apiClient.get(ENDPOINTS.SURPLUS);
    await mockDelay();
    return ok(getMockState().surplus);
  },

  async createSurplusReport(data) {
    if (appConfig.isApiMode) return apiClient.post(ENDPOINTS.SURPLUS, data);
    await mockDelay();
    const state = getMockState();
    const event = state.events.find((e) => e.id === data.eventId);
    const created = {
      id: nextId('sur'),
      eventName: event?.name || 'Direct Donor Entry',
      donorOrgId: event?.organisationId || 'org-2',
      donorName: event?.organisationName || 'Sahyadri Campus Dining Services',
      remainingQty: Number(data.quantity),
      status: data.status || 'Pending Verification',
      verificationStatus: data.status === 'Draft' ? 'Not Submitted' : 'Pending',
      verifiedBy: null,
      verifiedAt: null,
      verificationNotes: '',
      attachments: data.attachments || [],
      history: [
        {
          timestamp: new Date().toISOString(),
          actor: 'Current Demo User',
          action: `Reported surplus (${data.quantity} ${data.unit})`,
        },
      ],
      ...data,
    };
    state.surplus.unshift(created);
    if (created.status === 'Pending Verification') {
      pushNotification(state, {
        type: 'New surplus report',
        title: `New surplus report: ${created.foodItem}`,
        message: `${created.quantity} ${created.unit} submitted for human verification.`,
        link: '/verification',
      });
    }
    saveMockState(state);
    return ok(created, 'Surplus report submitted');
  },

  async updateSurplusReport(id, data) {
    if (appConfig.isApiMode) return apiClient.put(`${ENDPOINTS.SURPLUS}/${id}`, data);
    await mockDelay();
    const state = getMockState();
    const idx = state.surplus.findIndex((s) => s.id === id);
    if (idx === -1) return fail('Surplus report not found');
    state.surplus[idx] = { ...state.surplus[idx], ...data };
    saveMockState(state);
    return ok(state.surplus[idx], 'Surplus report updated');
  },
};
