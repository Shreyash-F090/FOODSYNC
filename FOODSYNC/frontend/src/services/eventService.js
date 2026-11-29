import appConfig from '../config/appConfig';
import apiClient from './api/apiClient';
import { ENDPOINTS } from './api/endpoints';
import { fail, getMockState, mockDelay, nextId, ok, saveMockState } from './mock/mockStore';

export const eventService = {
  async getEvents() {
    if (appConfig.isApiMode) return apiClient.get(ENDPOINTS.EVENTS);
    await mockDelay();
    return ok(getMockState().events);
  },

  async getEventById(id) {
    if (appConfig.isApiMode) return apiClient.get(`${ENDPOINTS.EVENTS}/${id}`);
    await mockDelay();
    const found = getMockState().events.find((e) => e.id === id);
    return found ? ok(found) : fail('Event not found');
  },

  async createEvent(data) {
    if (appConfig.isApiMode) return apiClient.post(ENDPOINTS.EVENTS, data);
    await mockDelay();
    const state = getMockState();
    const created = {
      id: nextId('evt'),
      organisationId: 'org-2',
      organisationName: 'Sahyadri Campus Dining Services',
      menu: data.menu || [
        { id: nextId('m'), name: 'Steamed Rice', category: 'Cooked Grains & Rice', portionGrams: 180 },
        { id: nextId('m'), name: 'Seasonal Dal', category: 'Prepared Curries & Stews', portionGrams: 140 },
      ],
      ...data,
    };
    state.events.unshift(created);
    saveMockState(state);
    return ok(created, 'Event created successfully');
  },

  async updateEvent(id, data) {
    if (appConfig.isApiMode) return apiClient.put(`${ENDPOINTS.EVENTS}/${id}`, data);
    await mockDelay();
    const state = getMockState();
    const idx = state.events.findIndex((e) => e.id === id);
    if (idx === -1) return fail('Event not found');
    state.events[idx] = { ...state.events[idx], ...data };
    saveMockState(state);
    return ok(state.events[idx], 'Event updated successfully');
  },

  async deleteEvent(id) {
    if (appConfig.isApiMode) return apiClient.delete(`${ENDPOINTS.EVENTS}/${id}`);
    await mockDelay();
    const state = getMockState();
    state.events = state.events.filter((e) => e.id !== id);
    saveMockState(state);
    return ok({ id }, 'Event deleted');
  },
};
