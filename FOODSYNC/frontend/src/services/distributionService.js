import appConfig from '../config/appConfig';
import apiClient from './api/apiClient';
import { ENDPOINTS } from './api/endpoints';
import { fail, getMockState, mockDelay, ok, pushNotification, saveMockState } from './mock/mockStore';

export const distributionService = {
  async getDistributions() {
    if (appConfig.isApiMode) return apiClient.get(ENDPOINTS.DISTRIBUTIONS.BASE);
    await mockDelay();
    return ok(getMockState().distributions);
  },

  async confirmDistribution(id, { receivedKg, distributedKg, distributionDate, status, notes }) {
    if (appConfig.isApiMode) {
      return apiClient.post(ENDPOINTS.DISTRIBUTIONS.CONFIRM(id), {
        receivedKg,
        distributedKg,
        distributionDate,
        status,
        notes,
      });
    }
    await mockDelay();
    const state = getMockState();
    const dist = state.distributions.find((d) => d.id === id);
    if (!dist) return fail('Distribution record not found');

    if (dist.collectedKg <= 0) {
      return fail('Food must be marked as Collected before confirming receipt and distribution.');
    }
    if (Number(receivedKg) > dist.collectedKg) {
      return fail(`Received quantity cannot exceed collected quantity (${dist.collectedKg} kg).`);
    }
    if (Number(distributedKg) > Number(receivedKg)) {
      return fail('Distributed quantity cannot exceed received quantity.');
    }

    dist.receivedKg = Number(receivedKg);
    dist.distributedKg = Number(distributedKg);
    dist.distributionDate = distributionDate || new Date().toISOString();
    dist.status = status;
    dist.notes = notes || dist.notes;

    if (status === 'Distributed') {
      const alc = state.allocations.find((a) => a.id === dist.allocationId);
      if (alc) {
        alc.status = 'Completed';
        const sur = state.surplus.find((s) => s.id === alc.surplusId);
        if (sur && sur.remainingQty === 0) sur.status = 'Distributed';
      }
      pushNotification(state, {
        type: 'Distribution confirmation',
        title: `Distribution confirmed (${dist.distributedKg} kg)`,
        message: `${dist.recipientName} recorded final distribution for ${dist.foodItem}.`,
        link: '/analytics',
      });
    }

    saveMockState(state);
    return ok(dist, 'Distribution record updated');
  },
};
