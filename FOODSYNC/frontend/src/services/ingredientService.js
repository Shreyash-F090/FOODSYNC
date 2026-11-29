import appConfig from '../config/appConfig';
import apiClient from './api/apiClient';
import { ENDPOINTS } from './api/endpoints';
import { fail, getMockState, mockDelay, nextId, ok, saveMockState } from './mock/mockStore';

export const ingredientService = {
  async getIngredients() {
    if (appConfig.isApiMode) return apiClient.get(ENDPOINTS.INGREDIENTS);
    await mockDelay();
    return ok(getMockState().ingredients);
  },

  async createIngredient(data) {
    if (appConfig.isApiMode) return apiClient.post(ENDPOINTS.INGREDIENTS, data);
    await mockDelay();
    const state = getMockState();
    const created = { id: nextId('ing'), ...data };
    state.ingredients.unshift(created);
    saveMockState(state);
    return ok(created, 'Ingredient added to inventory');
  },

  async updateIngredient(id, data) {
    if (appConfig.isApiMode) return apiClient.put(`${ENDPOINTS.INGREDIENTS}/${id}`, data);
    await mockDelay();
    const state = getMockState();
    const idx = state.ingredients.findIndex((i) => i.id === id);
    if (idx === -1) return fail('Ingredient not found');
    state.ingredients[idx] = { ...state.ingredients[idx], ...data };
    saveMockState(state);
    return ok(state.ingredients[idx], 'Ingredient updated');
  },

  async deleteIngredient(id) {
    if (appConfig.isApiMode) return apiClient.delete(`${ENDPOINTS.INGREDIENTS}/${id}`);
    await mockDelay();
    const state = getMockState();
    state.ingredients = state.ingredients.filter((i) => i.id !== id);
    saveMockState(state);
    return ok({ id }, 'Ingredient removed');
  },
};
