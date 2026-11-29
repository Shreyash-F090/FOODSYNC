import appConfig from '../config/appConfig';
import apiClient from './api/apiClient';
import { ENDPOINTS } from './api/endpoints';
import { fail, getMockState, mockDelay, ok, pushNotification, saveMockState } from './mock/mockStore';

export const verificationService = {
  async getVerificationQueue() {
    if (appConfig.isApiMode) return apiClient.get(ENDPOINTS.VERIFICATION.PENDING);
    await mockDelay();
    const all = getMockState().surplus;
    return ok({
      pending: all.filter((s) => s.status === 'Pending Verification' || s.status === 'Reported'),
      completed: all.filter(
        (s) =>
          s.verificationStatus === 'Approved' ||
          s.verificationStatus === 'Rejected' ||
          s.verificationStatus === 'Info Requested'
      ),
    });
  },

  async submitDecision(surplusId, { decision, notes, rejectionReason, checklist, verifierName }) {
    if (appConfig.isApiMode) {
      return apiClient.post(ENDPOINTS.VERIFICATION.DECISION(surplusId), {
        decision,
        notes,
        rejectionReason,
        checklist,
      });
    }
    await mockDelay();
    const state = getMockState();
    const item = state.surplus.find((s) => s.id === surplusId);
    if (!item) return fail('Surplus item not found');

    const timestamp = new Date().toISOString();
    if (decision === 'APPROVE') {
      item.status = 'Verified Eligible';
      item.verificationStatus = 'Approved';
      item.verificationNotes = notes || 'Verified eligible by human reviewer.';
    } else if (decision === 'REJECT') {
      item.status = 'Verified Ineligible';
      item.verificationStatus = 'Rejected';
      item.verificationNotes = `${rejectionReason || 'Failed inspection'}${notes ? ` — ${notes}` : ''}`;
    } else {
      item.status = 'Reported';
      item.verificationStatus = 'Info Requested';
      item.verificationNotes = notes || 'Additional handling/temperature documentation requested.';
    }
    item.verifiedBy = verifierName || 'Vikram Joshi';
    item.verifiedAt = timestamp;
    item.checklist = checklist;
    item.history = [
      ...(item.history || []),
      {
        timestamp,
        actor: item.verifiedBy,
        action: `Verification decision: ${item.verificationStatus}`,
      },
    ];

    pushNotification(state, {
      type: 'Verification decision',
      title: `${item.foodItem}: ${item.status}`,
      message: `${item.verifiedBy} recorded decision (${item.verificationStatus}).`,
      link: item.status === 'Verified Eligible' ? '/allocation' : '/surplus',
    });

    saveMockState(state);
    return ok(item, `Surplus marked as ${item.status}`);
  },
};
