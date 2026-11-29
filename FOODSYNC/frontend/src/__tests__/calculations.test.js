import { describe, expect, it } from 'vitest';
import {
  calculateAbsoluteError,
  calculateFulfilmentEquity,
  calculateMAE,
  calculatePercentageError,
  calculateRMSE,
  computePreparationEstimate,
} from '../utils/calculations';

describe('Forecast & Research Calculation Helpers', () => {
  it('computes MAE, RMSE, and percentage error accurately and guards division by zero', () => {
    const records = [
      { predictedKg: 100, actualConsumedKg: 90 },
      { predictedKg: 120, actualConsumedKg: 110 },
    ];
    expect(calculateAbsoluteError(100, 90)).toBe(10);
    expect(calculateMAE(records)).toBe(10);
    expect(calculateRMSE(records)).toBe(10);
    expect(calculatePercentageError(100, 0)).toBeNull();
    expect(calculatePercentageError(110, 100)).toBe(10);
  });

  it('narrows uncertainty band transparently as historical data increases', () => {
    const baseline = computePreparationEstimate({
      expectedAttendees: 200,
      servingStyle: 'Buffet',
      menuItems: [{ portionGrams: 500 }],
      historicalRecordsCount: 0,
    });
    const calibrated = computePreparationEstimate({
      expectedAttendees: 200,
      servingStyle: 'Buffet',
      menuItems: [{ portionGrams: 500 }],
      historicalRecordsCount: 6,
    });
    expect(baseline.uncertaintyBandPercent).toBeGreaterThan(calibrated.uncertaintyBandPercent);
    expect(baseline.isDemoEstimate).toBe(true);
  });

  it('returns 100% equity for identical fulfilment ratios and lower score for unequal ratios', () => {
    expect(calculateFulfilmentEquity([0.8, 0.8, 0.8])).toBe(100);
    expect(calculateFulfilmentEquity([1.0, 0.0, 0.0])).toBeLessThan(50);
  });
});
