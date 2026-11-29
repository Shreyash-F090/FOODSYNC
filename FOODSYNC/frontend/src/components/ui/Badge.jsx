import React from 'react';

const STATUS_TONE_MAP = {
  // Positive / Complete
  'Verified Eligible': 'success',
  Approved: 'success',
  Active: 'success',
  Completed: 'success',
  Collected: 'success',
  Distributed: 'success',
  Fulfilled: 'success',
  Accepted: 'success',
  Confirmed: 'success',
  // Warning / In-Progress
  'Pending Verification': 'warning',
  Pending: 'warning',
  'Pending Offer': 'warning',
  'Pending Receipt': 'warning',
  'Awaiting Confirmation': 'warning',
  'Partially Allocated': 'warning',
  'Partially Fulfilled': 'warning',
  Partial: 'warning',
  'In Progress': 'warning',
  'In Distribution': 'warning',
  'Info Requested': 'warning',
  Medium: 'warning',
  High: 'warning',
  // Info / Scheduled
  Scheduled: 'info',
  Planned: 'info',
  Reported: 'info',
  Submitted: 'info',
  Allocated: 'info',
  Received: 'info',
  'Ready for Pickup': 'info',
  Low: 'info',
  // Danger / Ineligible / Failed
  'Verified Ineligible': 'danger',
  Rejected: 'danger',
  Expired: 'danger',
  Failed: 'danger',
  Cancelled: 'danger',
  Declined: 'danger',
  Critical: 'danger',
  Suspended: 'danger',
  // Neutral
  Draft: 'neutral',
  'Not Submitted': 'neutral',
};

const TONE_CLASSES = {
  success: 'bg-status-success/10 text-status-success border-status-success/25',
  warning: 'bg-status-warning/10 text-status-warning border-status-warning/25',
  danger: 'bg-status-danger/10 text-status-danger border-status-danger/25',
  info: 'bg-status-info/10 text-status-info border-status-info/25',
  primary: 'bg-secondary text-primary border-primary/20',
  accent: 'bg-accent/15 text-ink-primary border-accent/35',
  neutral: 'bg-background text-ink-secondary border-border',
};

export function Badge({ children, tone, className = '' }) {
  const resolvedTone = tone || STATUS_TONE_MAP[String(children)] || 'neutral';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
        TONE_CLASSES[resolvedTone] || TONE_CLASSES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}
