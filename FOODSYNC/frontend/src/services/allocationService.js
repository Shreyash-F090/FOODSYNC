import appConfig from '../config/appConfig';
import apiClient from './api/apiClient';
import { ENDPOINTS } from './api/endpoints';
import { generateDemoRecommendations } from '../features/allocation/recommendationEngine';
import { fail, getMockState, mockDelay, nextId, ok, pushNotification, saveMockState } from './mock/mockStore';

export const allocationService = {
  async getAllocations() {
    if (appConfig.isApiMode) return apiClient.get(ENDPOINTS.ALLOCATIONS.BASE);
    await mockDelay();
    return ok(getMockState().allocations);
  },

  async getRecommendations() {
    if (appConfig.isApiMode) return apiClient.get(ENDPOINTS.ALLOCATIONS.RECOMMENDATIONS);
    await mockDelay();
    const state = getMockState();
    const recs = generateDemoRecommendations(state.surplus, state.demands);
    return ok(recs);
  },

  async createAllocation({ surplusId, demandId, quantityKg, demoScore, explanations }) {
    if (appConfig.isApiMode) {
      return apiClient.post(ENDPOINTS.ALLOCATIONS.BASE, { surplusId, demandId, quantityKg });
    }
    await mockDelay();
    const state = getMockState();
    const surplus = state.surplus.find((s) => s.id === surplusId);
    const demand = state.demands.find((d) => d.id === demandId);

    if (!surplus || !demand) return fail('Selected surplus or demand record no longer exists.');
    if (surplus.status !== 'Verified Eligible' && surplus.status !== 'Partially Allocated') {
      return fail('Constraint violation: Only Verified Eligible food can be allocated.');
    }
    const qty = Number(quantityKg);
    const unmet = Number(demand.requiredQuantity) - Number(demand.fulfilledQuantity || 0);
    if (qty <= 0 || qty > surplus.remainingQty) {
      return fail(`Constraint violation: Quantity cannot exceed available inventory (${surplus.remainingQty} kg).`);
    }
    if (qty > unmet) {
      return fail(`Constraint violation: Quantity cannot exceed recipient unmet demand (${unmet} kg).`);
    }
    if (demand.recipientCapacityKg && qty > demand.recipientCapacityKg) {
      return fail(`Constraint violation: Quantity exceeds recipient capacity (${demand.recipientCapacityKg} kg).`);
    }

    const allocationId = nextId('alc');
    const now = new Date().toISOString();

    const allocation = {
      id: allocationId,
      surplusId: surplus.id,
      demandId: demand.id,
      donorName: surplus.donorName,
      recipientOrgId: demand.recipientOrgId,
      recipientName: demand.recipientName,
      foodItem: surplus.foodItem,
      quantityKg: qty,
      unit: surplus.unit,
      status: 'Confirmed',
      recipientOfferStatus: 'Pending Offer',
      strategyUsed: 'Proposed Equity-Aware Constrained Allocation',
      demoScore: demoScore || 85,
      estimatedDistanceKm: demand.estimatedDistanceKm || 5.0,
      collectionDeadline: surplus.availabilityDeadline,
      createdAt: now,
      explanations: explanations || ['Confirmed via constrained allocation workflow.'],
    };

    // Update surplus remaining & status
    surplus.remainingQty = Number((surplus.remainingQty - qty).toFixed(1));
    surplus.status = surplus.remainingQty <= 0 ? 'Allocated' : 'Partially Allocated';

    // Update demand fulfilment & status
    demand.fulfilledQuantity = Number(((demand.fulfilledQuantity || 0) + qty).toFixed(1));
    demand.status =
      demand.fulfilledQuantity >= demand.requiredQuantity ? 'Fulfilled' : 'Partially Fulfilled';

    // Automatically stage linked collection & distribution tracking records
    const collectionId = nextId('col');
    state.collections.unshift({
      id: collectionId,
      allocationId,
      donorName: surplus.donorName,
      recipientName: demand.recipientName,
      foodItem: surplus.foodItem,
      quantityKg: qty,
      unit: surplus.unit,
      collectionDeadline: surplus.availabilityDeadline,
      pickupLocation: 'Donor Kitchen Dispatch Bay',
      pickupContact: surplus.donorName,
      status: 'Awaiting Confirmation',
      failureReason: '',
      notes: 'Created automatically upon allocation confirmation.',
      timeline: [
        { status: 'Awaiting Confirmation', timestamp: now, note: `Allocation ${allocationId} confirmed (${qty} kg).` },
      ],
    });

    state.distributions.unshift({
      id: nextId('dist'),
      allocationId,
      collectionId,
      recipientName: demand.recipientName,
      foodItem: surplus.foodItem,
      allocatedKg: qty,
      collectedKg: 0,
      receivedKg: 0,
      distributedKg: 0,
      distributionDate: null,
      status: 'Pending Receipt',
      notes: 'Awaiting collection confirmation.',
    });

    state.allocations.unshift(allocation);
    pushNotification(state, {
      type: 'Allocation recommendation',
      title: `Allocation ${allocationId} confirmed`,
      message: `${qty} ${surplus.unit} of ${surplus.foodItem} allocated to ${demand.recipientName}.`,
      link: '/collection',
    });

    saveMockState(state);
    return ok(allocation, 'Allocation confirmed and queued for collection');
  },

  async respondToOffer(allocationId, offerDecision) {
    if (appConfig.isApiMode) {
      return apiClient.patch(ENDPOINTS.ALLOCATIONS.STATUS(allocationId), { recipientOfferStatus: offerDecision });
    }
    await mockDelay();
    const state = getMockState();
    const alc = state.allocations.find((a) => a.id === allocationId);
    if (!alc) return fail('Allocation not found');
    alc.recipientOfferStatus = offerDecision;
    if (offerDecision === 'Declined') {
      return this.cancelAllocation(allocationId);
    }
    pushNotification(state, {
      type: 'Allocation acceptance',
      title: `Allocation ${allocationId} accepted`,
      message: `${alc.recipientName} accepted ${alc.quantityKg} ${alc.unit} of ${alc.foodItem}.`,
      link: '/collection',
    });
    saveMockState(state);
    return ok(alc, `Allocation offer ${offerDecision}`);
  },

  async cancelAllocation(allocationId) {
    if (appConfig.isApiMode) {
      return apiClient.patch(ENDPOINTS.ALLOCATIONS.STATUS(allocationId), { status: 'Cancelled' });
    }
    await mockDelay();
    const state = getMockState();
    const alc = state.allocations.find((a) => a.id === allocationId);
    if (!alc) return fail('Allocation not found');
    if (alc.status === 'Cancelled' || alc.status === 'Completed') {
      return fail('Allocation cannot be cancelled in its current state.');
    }

    alc.status = 'Cancelled';
    // Restore surplus & demand quantities cleanly
    const surplus = state.surplus.find((s) => s.id === alc.surplusId);
    if (surplus) {
      surplus.remainingQty = Number((surplus.remainingQty + alc.quantityKg).toFixed(1));
      surplus.status = surplus.remainingQty >= surplus.quantity ? 'Verified Eligible' : 'Partially Allocated';
    }
    const demand = state.demands.find((d) => d.id === alc.demandId);
    if (demand) {
      demand.fulfilledQuantity = Math.max(0, Number(((demand.fulfilledQuantity || 0) - alc.quantityKg).toFixed(1)));
      demand.status = demand.fulfilledQuantity > 0 ? 'Partially Fulfilled' : 'Active';
    }
    const col = state.collections.find((c) => c.allocationId === allocationId);
    if (col) col.status = 'Cancelled';

    saveMockState(state);
    return ok(alc, 'Allocation cancelled and quantities restored');
  },
};
