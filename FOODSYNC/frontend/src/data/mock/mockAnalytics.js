export const MOCK_MONTHLY_TRENDS = [
  { month: 'Jul', reportedSurplusKg: 98, verifiedEligibleKg: 76, allocatedKg: 68, collectedKg: 62, distributedKg: 60 },
  { month: 'Aug', reportedSurplusKg: 112, verifiedEligibleKg: 91, allocatedKg: 84, collectedKg: 79, distributedKg: 77 },
  { month: 'Sep', reportedSurplusKg: 104, verifiedEligibleKg: 88, allocatedKg: 82, collectedKg: 78, distributedKg: 76 },
  { month: 'Oct', reportedSurplusKg: 126, verifiedEligibleKg: 105, allocatedKg: 97, collectedKg: 92, distributedKg: 89 },
  { month: 'Nov', reportedSurplusKg: 132, verifiedEligibleKg: 82, allocatedKg: 34, collectedKg: 14, distributedKg: 14 },
];

export const METRIC_DEFINITIONS = {
  mae: 'Mean Absolute Error (kg): Average absolute difference between predicted preparation quantity and actual consumed quantity across evaluated events.',
  rmse: 'Root Mean Squared Error (kg): Square root of average squared forecast errors; penalizes larger deviations more heavily.',
  avoidableSurplus: 'Estimated Avoidable Surplus (kg): Over-prepared quantity estimated from preparation vs. actual consumption variance. Distinct from reported or eligible surplus.',
  eligibleUtilisation: 'Percentage of Verified Eligible surplus quantity successfully allocated to compatible recipients before expiry.',
  demandFulfilment: 'Percentage of active recipient demand quantity covered by confirmed allocations.',
  fulfilmentEquity: '1 - Gini index (0-100%) measuring how evenly unmet demand is satisfied across recipient organisations.',
  collectionSuccess: 'Percentage of confirmed allocated food physically picked up before deadline.',
  distributionRate: 'Percentage of collected food verified as distributed to end beneficiaries.',
};
