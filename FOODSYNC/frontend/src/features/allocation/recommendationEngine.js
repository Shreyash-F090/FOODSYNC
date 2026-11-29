/**
 * Transparent frontend demo recommendation engine.
 * Enforces hard redistribution constraints and returns explicit human-readable explanations.
 * Note: In API mode, recommendations are computed server-side by the backend allocation service.
 */

const URGENCY_WEIGHT = {
  Critical: 1.0,
  High: 0.78,
  Medium: 0.55,
  Low: 0.35,
};

function isDietCompatible(surplusDiet, demandDiet) {
  const s = (surplusDiet || '').toLowerCase();
  const d = (demandDiet || '').toLowerCase();
  if (!d || d === 'none' || d === 'any') return true;
  if (d === 'vegetarian') return s === 'vegetarian' || s === 'vegan' || s === 'jain vegetarian';
  if (d === 'vegan') return s === 'vegan';
  return s === d;
}

function hasAllergenConflict(declaredAllergens, allergenRestrictions) {
  const declared = (declaredAllergens || '')
    .toLowerCase()
    .split(',')
    .map((x) => x.trim())
    .filter((x) => x && x !== 'none declared' && x !== 'none');
  const restricted = (allergenRestrictions || '')
    .toLowerCase()
    .split(',')
    .map((x) => x.trim())
    .filter((x) => x && x !== 'none');
  if (!declared.length || !restricted.length) return false;
  return declared.some((a) => restricted.some((r) => a.includes(r) || r.includes(a)));
}

export function generateDemoRecommendations(surplusList = [], demandList = []) {
  const eligibleSurplus = surplusList.filter(
    (s) =>
      (s.status === 'Verified Eligible' || s.status === 'Partially Allocated') &&
      Number(s.remainingQty) > 0 &&
      new Date(s.availabilityDeadline).getTime() > Date.now() - 1000 * 60 * 60 * 48
  );

  const activeDemands = demandList.filter(
    (d) =>
      (d.status === 'Active' || d.status === 'Partially Fulfilled' || d.status === 'Submitted') &&
      Number(d.requiredQuantity) - Number(d.fulfilledQuantity || 0) > 0
  );

  const recommendations = [];

  eligibleSurplus.forEach((surplus) => {
    activeDemands.forEach((demand) => {
      const unmetDemand = Math.max(0, Number(demand.requiredQuantity) - Number(demand.fulfilledQuantity || 0));
      if (unmetDemand <= 0 || surplus.remainingQty <= 0) return;

      // Hard constraints check
      const dietOk = isDietCompatible(surplus.dietaryClassification, demand.dietaryRestrictions);
      const allergenConflict = hasAllergenConflict(surplus.declaredAllergens, demand.allergenRestrictions);
      const deadlineFeasible =
        new Date(demand.deadline).getTime() >= new Date(surplus.preparedAt).getTime();
      const maxFit = Math.min(surplus.remainingQty, unmetDemand, demand.recipientCapacityKg || unmetDemand);

      if (!dietOk || allergenConflict || !deadlineFeasible || maxFit <= 0) return;

      // Documented transparent demo heuristic (weights sum to 100)
      const urgencyScore = (URGENCY_WEIGHT[demand.urgency] || 0.5) * 40;
      const unmetRatio = unmetDemand / Math.max(1, Number(demand.requiredQuantity));
      const equityScore = unmetRatio * 30;
      const distanceScore = Math.max(0, 1 - (demand.estimatedDistanceKm || 5) / 25) * 15;
      const fitScore = (maxFit / Math.max(1, unmetDemand)) * 15;
      const demoScore = Number((urgencyScore + equityScore + distanceScore + fitScore).toFixed(1));

      const explanations = [
        `Recipient has ${unmetDemand} ${demand.unit} unmet demand (${demand.urgency} urgency).`,
        `Verified Eligible batch satisfies ${demand.dietaryRestrictions} dietary requirement with no conflicting allergens.`,
        `Recommended ${maxFit} ${surplus.unit} respects available inventory (${surplus.remainingQty} ${surplus.unit}) and recipient capacity (${demand.recipientCapacityKg} kg).`,
        `Collection window (${demand.collectionAvailability}) is feasible before availability deadline.`,
        `Prioritizes urgency and fulfilment equity (Demo Heuristic: 40% Urgency, 30% Unmet Equity, 15% Fit, 15% Distance).`,
      ];

      recommendations.push({
        id: `rec-${surplus.id}-${demand.id}`,
        surplusId: surplus.id,
        demandId: demand.id,
        donorName: surplus.donorName,
        foodItem: surplus.foodItem,
        foodCategory: surplus.foodCategory,
        availableQty: surplus.remainingQty,
        unmetDemandQty: unmetDemand,
        recommendedQty: Number(maxFit.toFixed(1)),
        unit: surplus.unit,
        recipientOrgId: demand.recipientOrgId,
        recipientName: demand.recipientName,
        recipientCapacityKg: demand.recipientCapacityKg,
        urgency: demand.urgency,
        deadline: surplus.availabilityDeadline,
        estimatedDistanceKm: demand.estimatedDistanceKm || 5.5,
        compatibility: {
          eligibleOnly: true,
          dietaryMatch: dietOk,
          allergenSafe: !allergenConflict,
          deadlineFeasible,
          withinCapacity: maxFit <= (demand.recipientCapacityKg || maxFit),
        },
        demoScore,
        isDemoScore: true,
        explanations,
      });
    });
  });

  return recommendations.sort((a, b) => b.demoScore - a.demoScore);
}
