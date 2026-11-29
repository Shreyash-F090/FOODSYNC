import appConfig from '../config/appConfig';
import apiClient from './api/apiClient';
import { ENDPOINTS } from './api/endpoints';
import { fail, getMockState, mockDelay, ok, pushNotification, saveMockState } from './mock/mockStore';

export const collectionService = {
  async getCollections() {
    if (appConfig.isApiMode) return apiClient.get(ENDPOINTS.COLLECTIONS.BASE);
    await mockDelay();
    return ok(getMockState().collections);
  },

  async updateCollectionStatus(id, { status, note, failureReason }) {
    if (appConfig.isApiMode) {
      return apiClient.patch(ENDPOINTS.COLLECTIONS.STATUS(id), { status, note, failureReason });
    }
    await mockDelay();
    const state = getMockState();
    const col = state.collections.find((c) => c.id === id);
    if (!col) return fail('Collection record not found');

    const now = new Date().toISOString();
    col.status = status;
    if (note) col.notes = note;
    if (status === 'Failed') col.failureReason = failureReason || 'Pickup missed / logistical failure';
    col.timeline = [
      ...(col.timeline || []),
      {
        status,
        timestamp: now,
        note: note || (status === 'Failed' ? col.failureReason : `Status updated to ${status}`),
      },
    ];

    // Sync downstream distribution & surplus only when physically collected
    if (status === 'Collected') {
      const dist = state.distributions.find((d) => d.collectionId === col.id);
      if (dist) {
        dist.collectedKg = col.quantityKg;
        if (dist.status === 'Pending Receipt') dist.status = 'Received';
      }
      const alc = state.allocations.find((a) => a.id === col.allocationId);
      if (alc) {
        const sur = state.surplus.find((s) => s.id === alc.surplusId);
        if (sur && sur.remainingQty === 0) sur.status = 'Collected';
      }
      pushNotification(state, {
        type: 'Collection confirmation',
        title: `Collection ${col.id} completed`,
        message: `${col.quantityKg} ${col.unit} picked up by ${col.recipientName}. Ready for distribution confirmation.`,
        link: '/distribution',
      });
    }

    saveMockState(state);
    return ok(col, `Collection status updated to ${status}`);
  },
};
