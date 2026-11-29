import appConfig from '../config/appConfig';
import apiClient from './api/apiClient';
import { ENDPOINTS } from './api/endpoints';
import { calculateFulfilmentEquity, calculateMAE, calculateRMSE } from '../utils/calculations';
import { getMockState, mockDelay, ok } from './mock/mockStore';

export const analyticsService = {
  async getDashboardOverview() {
    if (appConfig.isApiMode) return apiClient.get(ENDPOINTS.ANALYTICS);
    await mockDelay();
    const state = getMockState();

    const totalEvents = state.events.length;
    const estimatedPreparationKg = Number(
      state.events
        .reduce((sum, evt) => {
          const grams = (evt.menu || []).reduce((g, m) => g + (Number(m.portionGrams) || 0), 0);
          return sum + (evt.expectedAttendance * (grams || 480)) / 1000;
        }, 0)
        .toFixed(1)
    );

    const reportedSurplusKg = Number(
      state.surplus.reduce((s, r) => s + Number(r.quantity || 0), 0).toFixed(1)
    );
    const verifiedEligibleKg = Number(
      state.surplus
        .filter((r) => r.verificationStatus === 'Approved')
        .reduce((s, r) => s + Number(r.quantity || 0), 0)
        .toFixed(1)
    );
    const verifiedIneligibleKg = Number(
      state.surplus
        .filter((r) => r.verificationStatus === 'Rejected')
        .reduce((s, r) => s + Number(r.quantity || 0), 0)
        .toFixed(1)
    );
    const pendingVerificationKg = Number(
      state.surplus
        .filter((r) => r.verificationStatus === 'Pending')
        .reduce((s, r) => s + Number(r.quantity || 0), 0)
        .toFixed(1)
    );

    const activeAllocations = state.allocations.filter((a) => a.status !== 'Cancelled');
    const foodAllocatedKg = Number(
      activeAllocations.reduce((s, a) => s + Number(a.quantityKg || 0), 0).toFixed(1)
    );
    const foodCollectedKg = Number(
      state.distributions.reduce((s, d) => s + Number(d.collectedKg || 0), 0).toFixed(1)
    );
    const foodDistributedKg = Number(
      state.distributions.reduce((s, d) => s + Number(d.distributedKg || 0), 0).toFixed(1)
    );

    const activeDemands = state.demands.filter(
      (d) => d.status !== 'Cancelled' && d.status !== 'Expired'
    );
    const totalDemandKg = Number(
      activeDemands.reduce((s, d) => s + Number(d.requiredQuantity || 0), 0).toFixed(1)
    );
    const pendingDemandKg = Number(
      activeDemands
        .reduce((s, d) => s + Math.max(0, Number(d.requiredQuantity) - Number(d.fulfilledQuantity || 0)), 0)
        .toFixed(1)
    );

    const availableEligibleNowKg = Number(
      state.surplus
        .filter((s) => s.status === 'Verified Eligible' || s.status === 'Partially Allocated')
        .reduce((sum, s) => sum + Number(s.remainingQty || 0), 0)
        .toFixed(1)
    );

    const mae = calculateMAE(state.forecastEvaluations);
    const rmse = calculateRMSE(state.forecastEvaluations);

    const avoidableSurplusKg = Number(
      state.forecastEvaluations
        .reduce((s, e) => s + Number(e.estimatedAvoidableSurplusKg || 0), 0)
        .toFixed(1)
    );
    const actualLeftoversKg = Number(
      state.forecastEvaluations
        .reduce((s, e) => s + Number(e.actualLeftoversKg || 0), 0)
        .toFixed(1)
    );

    const ratios = activeDemands.map((d) =>
      d.requiredQuantity > 0 ? Math.min(1, (d.fulfilledQuantity || 0) / d.requiredQuantity) : 0
    );
    const fulfilmentEquityPct = calculateFulfilmentEquity(ratios);

    const eligibleUtilisationPct =
      verifiedEligibleKg > 0 ? Number(((foodAllocatedKg / verifiedEligibleKg) * 100).toFixed(1)) : 0;
    const demandFulfilmentPct =
      totalDemandKg > 0
        ? Number((((totalDemandKg - pendingDemandKg) / totalDemandKg) * 100).toFixed(1))
        : 0;
    const collectionSuccessPct =
      foodAllocatedKg > 0 ? Number(((foodCollectedKg / foodAllocatedKg) * 100).toFixed(1)) : 0;
    const distributionRatePct =
      foodCollectedKg > 0 ? Number(((foodDistributedKg / foodCollectedKg) * 100).toFixed(1)) : 0;

    return ok({
      summary: {
        totalEvents,
        estimatedPreparationKg,
        reportedSurplusKg,
        verifiedEligibleKg,
        verifiedIneligibleKg,
        pendingVerificationKg,
        foodAllocatedKg,
        foodCollectedKg,
        foodDistributedKg,
        pendingDemandKg,
        totalDemandKg,
        availableEligibleNowKg,
        avoidableSurplusKg,
        actualLeftoversKg,
        mae,
        rmse,
        eligibleUtilisationPct,
        demandFulfilmentPct,
        collectionSuccessPct,
        distributionRatePct,
        fulfilmentEquityPct,
      },
      evaluations: state.forecastEvaluations,
      monthlyTrends: state.monthlyTrends,
      demandByRecipient: activeDemands.map((d) => ({
        recipient: d.recipientName.split(' ').slice(0, 2).join(' '),
        fullName: d.recipientName,
        requiredKg: d.requiredQuantity,
        fulfilledKg: d.fulfilledQuantity || 0,
        unmetKg: Math.max(0, d.requiredQuantity - (d.fulfilledQuantity || 0)),
      })),
      recentEvents: state.events.slice(0, 4),
      recentSurplus: state.surplus.slice(0, 4),
      pendingVerificationList: state.surplus.filter(
        (s) => s.status === 'Pending Verification' || s.status === 'Reported'
      ),
      pendingAllocations: state.allocations.filter((a) => a.status === 'Confirmed'),
      upcomingCollections: state.collections.filter(
        (c) => c.status !== 'Collected' && c.status !== 'Cancelled'
      ),
      recentNotifications: state.notifications.slice(0, 5),
      simulations: state.simulations,
      organisations: state.organisations,
      isDemoData: true,
    });
  },
};
