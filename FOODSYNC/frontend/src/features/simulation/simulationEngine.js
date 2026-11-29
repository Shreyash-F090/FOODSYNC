import { SIMULATION_STRATEGIES } from '../../utils/constants';

/**
 * Deterministic seeded pseudo-random generator (Mulberry32).
 * Guarantees identical inputs + seed always yield identical reproducible mock outputs.
 */
function createSeededRandom(seed) {
  let t = (Number(seed) || 1) >>> 0;
  return function next() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function round1(val) {
  return Number(val.toFixed(1));
}

export function runDeterministicSimulation(inputs) {
  const {
    attendance = 400,
    baseKgPerPerson = 0.52,
    consumptionVariabilityPct = 12,
    surplusAvailabilityPct = 18,
    recipientDemandKg = 60,
    eligibilityRatePct = 82,
    collectionWindowHours = 5,
    transportConstraintKm = 12,
    cancellationRatePct = 6,
    randomSeed = 42,
    selectedStrategy = 'all',
  } = inputs;

  const rng = createSeededRandom(randomSeed);
  const seedJitter = (rng() - 0.5) * 0.06; // Small reproducible deterministic perturbation

  const totalBaseFoodKg = Number(attendance) * Number(baseKgPerPerson);
  const variability = Number(consumptionVariabilityPct) / 100;
  const eligibilityRate = clamp(Number(eligibilityRatePct) / 100, 0.2, 1);
  const cancelRate = clamp(Number(cancellationRatePct) / 100, 0, 0.5);
  const windowFactor = clamp(Number(collectionWindowHours) / 6, 0.45, 1.1);
  const demandKg = Math.max(5, Number(recipientDemandKg));

  const strategiesToRun =
    selectedStrategy === 'all'
      ? SIMULATION_STRATEGIES
      : SIMULATION_STRATEGIES.filter((s) => s.id === selectedStrategy);

  const profiles = {
    fixed_per_person: {
      prepErrorMult: 1.0,
      avoidableMult: 1.0,
      utilMult: 0.74,
      collectMult: 0.88,
      distMult: 0.94,
      equityBase: 64,
      distKmMult: 1.55,
    },
    fcfs: {
      prepErrorMult: 0.58,
      avoidableMult: 0.62,
      utilMult: 0.86,
      collectMult: 0.92,
      distMult: 0.96,
      equityBase: 70,
      distKmMult: 1.32,
    },
    nearest_recipient: {
      prepErrorMult: 0.58,
      avoidableMult: 0.62,
      utilMult: 0.89,
      collectMult: 0.97,
      distMult: 0.96,
      equityBase: 73,
      distKmMult: 0.78,
    },
    equity_constrained: {
      prepErrorMult: 0.58,
      avoidableMult: 0.62,
      utilMult: 0.96,
      collectMult: 0.96,
      distMult: 0.98,
      equityBase: 91,
      distKmMult: 0.95,
    },
  };

  return strategiesToRun.map((strategy) => {
    const p = profiles[strategy.id] || profiles.fcfs;
    const rawPrepError = totalBaseFoodKg * variability * (0.85 + seedJitter) * p.prepErrorMult;
    const avoidableSurplusKg = Math.max(
      2,
      totalBaseFoodKg * (Number(surplusAvailabilityPct) / 100) * (0.72 + variability) * p.avoidableMult
    );
    const verifiedEligibleKg = avoidableSurplusKg * eligibilityRate;
    const usableEligibleKg = verifiedEligibleKg * clamp(p.utilMult * windowFactor, 0.35, 0.98);
    const allocatedKg = Math.min(usableEligibleKg, demandKg);

    const eligibleSurplusUtilisedPct =
      verifiedEligibleKg > 0 ? clamp((allocatedKg / verifiedEligibleKg) * 100, 0, 100) : 0;
    const allocationFulfilmentRatePct = clamp((allocatedKg / demandKg) * 100, 0, 100);
    const unmetDemandKg = Math.max(0, demandKg - allocatedKg);

    const collectionSuccessPct = clamp(
      (1 - cancelRate) * p.collectMult * (0.88 + 0.12 * windowFactor) * 100,
      25,
      99.2
    );
    const distributionRatePct = clamp(collectionSuccessPct * p.distMult, 20, 98.5);
    const fulfilmentEquityPct = clamp(
      p.equityBase + (allocationFulfilmentRatePct - 65) * 0.14 + seedJitter * 35,
      30,
      97.8
    );
    const estimatedDistanceKm = Math.max(
      2.5,
      Number(transportConstraintKm) * p.distKmMult * (1 + seedJitter)
    );

    return {
      strategyId: strategy.id,
      strategyName: strategy.name,
      shortName: strategy.shortName,
      predictionErrorKg: round1(rawPrepError),
      avoidableSurplusKg: round1(avoidableSurplusKg),
      eligibleSurplusUtilisedPct: round1(eligibleSurplusUtilisedPct),
      allocationFulfilmentRatePct: round1(allocationFulfilmentRatePct),
      unmetDemandKg: round1(unmetDemandKg),
      collectionSuccessPct: round1(collectionSuccessPct),
      distributionRatePct: round1(distributionRatePct),
      fulfilmentEquityPct: round1(fulfilmentEquityPct),
      estimatedDistanceKm: round1(estimatedDistanceKm),
    };
  });
}
