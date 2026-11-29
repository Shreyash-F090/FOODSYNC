import { describe, expect, it } from 'vitest';
import { runDeterministicSimulation } from '../features/simulation/simulationEngine';

describe('Deterministic Seeded Simulation Engine', () => {
  const baseInputs = {
    attendance: 450,
    baseKgPerPerson: 0.52,
    consumptionVariabilityPct: 12,
    surplusAvailabilityPct: 18,
    recipientDemandKg: 58,
    eligibilityRatePct: 82,
    collectionWindowHours: 5,
    transportConstraintKm: 12,
    cancellationRatePct: 6,
    randomSeed: 42,
    selectedStrategy: 'all',
  };

  it('produces identical reproducible outputs for identical inputs and seed', () => {
    const run1 = runDeterministicSimulation(baseInputs);
    const run2 = runDeterministicSimulation(baseInputs);
    expect(run1).toEqual(run2);
    expect(run1).toHaveLength(4);
  });

  it('yields higher fulfilment equity for the proposed equity-aware strategy than fixed baseline', () => {
    const results = runDeterministicSimulation(baseInputs);
    const baseline = results.find((r) => r.strategyId === 'fixed_per_person');
    const proposed = results.find((r) => r.strategyId === 'equity_constrained');
    expect(proposed.fulfilmentEquityPct).toBeGreaterThan(baseline.fulfilmentEquityPct);
  });
});
