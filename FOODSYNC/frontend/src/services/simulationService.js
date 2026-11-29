import appConfig from '../config/appConfig';
import apiClient from './api/apiClient';
import { ENDPOINTS } from './api/endpoints';
import { runDeterministicSimulation } from '../features/simulation/simulationEngine';
import { getMockState, mockDelay, nextId, ok, saveMockState } from './mock/mockStore';

export const simulationService = {
  async getSavedSimulations() {
    if (appConfig.isApiMode) return apiClient.get(ENDPOINTS.SIMULATIONS.BASE);
    await mockDelay();
    return ok(getMockState().simulations);
  },

  async runSimulation(inputs) {
    if (appConfig.isApiMode) return apiClient.post(ENDPOINTS.SIMULATIONS.RUN, inputs);
    await mockDelay(320);
    const results = runDeterministicSimulation(inputs);
    return ok(
      {
        inputs,
        results,
        isMockIllustrative: true,
        ranAt: new Date().toISOString(),
      },
      'Deterministic illustrative simulation completed'
    );
  },

  async saveSimulation(runRecord) {
    if (appConfig.isApiMode) return apiClient.post(ENDPOINTS.SIMULATIONS.BASE, runRecord);
    await mockDelay();
    const state = getMockState();
    const saved = {
      id: nextId('sim-run'),
      createdAt: new Date().toISOString(),
      isMockIllustrative: true,
      ...runRecord,
    };
    state.simulations.unshift(saved);
    saveMockState(state);
    return ok(saved, 'Simulation run saved to history');
  },

  async deleteSimulation(id) {
    if (appConfig.isApiMode) return apiClient.delete(`${ENDPOINTS.SIMULATIONS.BASE}/${id}`);
    await mockDelay();
    const state = getMockState();
    state.simulations = state.simulations.filter((s) => s.id !== id);
    saveMockState(state);
    return ok({ id }, 'Simulation record deleted');
  },
};
