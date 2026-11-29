import appConfig from '../config/appConfig';
import apiClient from './api/apiClient';
import { ENDPOINTS } from './api/endpoints';
import { computePreparationEstimate } from '../utils/calculations';
import { getMockState, mockDelay, nextId, ok, saveMockState } from './mock/mockStore';

export const preparationService = {
  async getEvaluations() {
    if (appConfig.isApiMode) return apiClient.get(ENDPOINTS.PREPARATION.EVALUATIONS);
    await mockDelay();
    return ok(getMockState().forecastEvaluations);
  },

  async generateForecast(payload) {
    if (appConfig.isApiMode) return apiClient.post(ENDPOINTS.PREPARATION.FORECAST, payload);
    await mockDelay();
    const state = getMockState();
    const historicalCount = state.forecastEvaluations.filter(
      (ev) => !payload.eventType || ev.eventType === payload.eventType
    ).length;

    const estimate = computePreparationEstimate({
      expectedAttendees: payload.expectedAttendees,
      servingStyle: payload.servingStyle,
      menuItems: payload.menuItems,
      historicalRecordsCount: historicalCount,
      bufferPercent: payload.bufferPercent ?? 5,
    });

    // Derive transparent ingredient requirement breakdown from current inventory
    const ratio = estimate.recommendedKg / 100;
    const ingredientPlan = state.ingredients.slice(0, 6).map((ing, i) => {
      const weights = [0.34, 0.16, 0.12, 0.18, 0.2, 0.05];
      const requiredQty = Number((ratio * (weights[i] || 0.1) * 100).toFixed(1));
      const procurementQty = Math.max(0, Number((requiredQty - ing.inventoryQty).toFixed(1)));
      return {
        ingredientId: ing.id,
        name: ing.name,
        requiredQty,
        availableInventory: ing.inventoryQty,
        procurementQty,
        unit: ing.unit,
        pricePerUnit: ing.pricePerUnit,
        estimatedCost: Math.round(requiredQty * ing.pricePerUnit),
      };
    });

    return ok(
      {
        ...estimate,
        ingredientPlan,
        estimatedProcurementCost: ingredientPlan.reduce((s, r) => s + r.estimatedCost, 0),
      },
      'Demo preparation estimate generated'
    );
  },

  async submitFeedback(payload) {
    if (appConfig.isApiMode) return apiClient.post(ENDPOINTS.PREPARATION.FEEDBACK, payload);
    await mockDelay();
    const state = getMockState();
    const event = state.events.find((e) => e.id === payload.eventId);
    const predictedKg =
      payload.predictedKg ||
      Number(((Number(event?.expectedAttendance || payload.actualAttendance) * 0.48)).toFixed(1));

    const record = {
      id: nextId('eval'),
      eventId: payload.eventId,
      eventName: event?.name || 'Recorded Event',
      eventType: event?.type || 'Other',
      date: event?.date || new Date().toISOString().slice(0, 10),
      expectedAttendance: event?.expectedAttendance || payload.actualAttendance,
      actualAttendance: Number(payload.actualAttendance),
      predictedKg,
      actualPreparedKg: Number(payload.actualPreparedKg),
      actualConsumedKg: Number(payload.actualConsumedKg),
      actualLeftoversKg: Number(payload.actualLeftoversKg),
      estimatedAvoidableSurplusKg: Number(
        Math.max(0, Number(payload.actualPreparedKg) - Number(payload.actualConsumedKg) - 3).toFixed(1)
      ),
      feedback: payload.feedback,
      notes: payload.notes || '',
    };
    state.forecastEvaluations.unshift(record);
    saveMockState(state);
    return ok(record, 'Actual consumption feedback recorded');
  },
};
