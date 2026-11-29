import { beforeEach, describe, expect, it } from 'vitest';
import { resetMockState } from '../services/mock/mockStore';
import { eventService } from '../services/eventService';
import { ingredientService } from '../services/ingredientService';
import { surplusService } from '../services/surplusService';
import { verificationService } from '../services/verificationService';
import { allocationService } from '../services/allocationService';
import { collectionService } from '../services/collectionService';
import { distributionService } from '../services/distributionService';

describe('Mock Service Layer CRUD & End-to-End Redistribution Workflow', () => {
  beforeEach(() => {
    resetMockState();
  });

  it('supports Event CRUD operations consistently in mock mode', async () => {
    const initial = await eventService.getEvents();
    const created = await eventService.createEvent({
      name: 'Campus Research Dinner',
      type: 'College event',
      date: '2026-12-10',
      location: 'Main Auditorium',
      expectedAttendance: 180,
      servingStyle: 'Buffet',
      status: 'Planned',
      description: 'Test research event.',
    });
    expect(created.success).toBe(true);
    const afterCreate = await eventService.getEvents();
    expect(afterCreate.data.length).toBe(initial.data.length + 1);

    await eventService.deleteEvent(created.data.id);
    const afterDelete = await eventService.getEvents();
    expect(afterDelete.data.length).toBe(initial.data.length);
  });

  it('supports Ingredient CRUD operations', async () => {
    const created = await ingredientService.createIngredient({
      name: 'Organic Moong Dal',
      category: 'Grains & Pulses',
      unit: 'kg',
      pricePerUnit: 140,
      inventoryQty: 40,
      storageInfo: 'Dry bin',
      supplier: 'Co-op',
    });
    expect(created.success).toBe(true);
    const updated = await ingredientService.updateIngredient(created.data.id, { inventoryQty: 55 });
    expect(updated.data.inventoryQty).toBe(55);
  });

  it('enforces eligibility, quantity constraints, collection and distribution stages in sequence', async () => {
    // 1. Report new surplus (enters Pending Verification — cannot be allocated yet)
    const sur = await surplusService.createSurplusReport({
      eventId: 'evt-101',
      foodItem: 'Test Dal Khichdi',
      quantity: 20,
      unit: 'kg',
      preparedAt: new Date().toISOString(),
      availabilityDeadline: new Date(Date.now() + 6 * 3600 * 1000).toISOString(),
      storageConditions: 'Hot-held (>= 63 C)',
      foodCategory: 'Cooked Grains & Rice',
      dietaryClassification: 'Vegan',
      declaredAllergens: 'None Declared',
      packagingInfo: 'Sealed trays',
      handlingInfo: 'Held in kitchen warmer',
      description: 'Batch for end-to-end test',
    });

    // Attempting allocation before human verification must reject
    await expect(
      allocationService.createAllocation({ surplusId: sur.data.id, demandId: 'dem-302', quantityKg: 10 })
    ).rejects.toMatchObject({ success: false });

    // 2. Human verifier approves batch
    const verified = await verificationService.submitDecision(sur.data.id, {
      decision: 'APPROVE',
      notes: 'Temp 68C checked',
      checklist: { descriptionReviewed: true },
      verifierName: 'Vikram Joshi',
    });
    expect(verified.data.status).toBe('Verified Eligible');

    // 3. Allocate 10 kg to active demand dem-302
    const alc = await allocationService.createAllocation({
      surplusId: sur.data.id,
      demandId: 'dem-302',
      quantityKg: 10,
    });
    expect(alc.success).toBe(true);

    // 4. Distribution before collection must reject
    const distBefore = (await distributionService.getDistributions()).data.find(
      (d) => d.allocationId === alc.data.id
    );
    await expect(
      distributionService.confirmDistribution(distBefore.id, {
        receivedKg: 10,
        distributedKg: 10,
        status: 'Distributed',
      })
    ).rejects.toMatchObject({ success: false });

    // 5. Mark collection as Collected, then confirm distribution
    const col = (await collectionService.getCollections()).data.find(
      (c) => c.allocationId === alc.data.id
    );
    await collectionService.updateCollectionStatus(col.id, { status: 'Collected', note: 'Handed over' });

    const distDone = await distributionService.confirmDistribution(distBefore.id, {
      receivedKg: 10,
      distributedKg: 10,
      status: 'Distributed',
      notes: 'Served at shelter',
    });
    expect(distDone.data.status).toBe('Distributed');
    expect(distDone.data.distributedKg).toBe(10);
  });
});
