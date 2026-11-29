import appConfig from '../config/appConfig';
import apiClient from './api/apiClient';
import { ENDPOINTS } from './api/endpoints';
import { getMockState, mockDelay, ok, saveMockState } from './mock/mockStore';

export const notificationService = {
  async getNotifications() {
    if (appConfig.isApiMode) return apiClient.get(ENDPOINTS.NOTIFICATIONS.BASE);
    await mockDelay();
    return ok(getMockState().notifications);
  },

  async markAsRead(id) {
    if (appConfig.isApiMode) return apiClient.patch(ENDPOINTS.NOTIFICATIONS.READ(id));
    await mockDelay(60);
    const state = getMockState();
    const item = state.notifications.find((n) => n.id === id);
    if (item) item.read = true;
    saveMockState(state);
    return ok(item);
  },

  async markAllAsRead() {
    if (appConfig.isApiMode) return apiClient.patch(ENDPOINTS.NOTIFICATIONS.READ_ALL);
    await mockDelay(80);
    const state = getMockState();
    state.notifications.forEach((n) => {
      n.read = true;
    });
    saveMockState(state);
    return ok(state.notifications, 'All notifications marked as read');
  },
};
