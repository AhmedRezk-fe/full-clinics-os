// Shared status labels + pill classes — Arabic labels via t(), never raw
// enums in the UI. Used by bookings, overview, inbox, billing.
import { t } from './i18n';

const LABEL_KEYS: Record<string, string> = {
  PENDING: 'status.pending',
  DOCTOR_ACCEPTED: 'status.accepted',
  DOCTOR_REJECTED: 'status.rejected',
  CANCELLED: 'status.cancelled',
  RESCHEDULED: 'status.rescheduled',
  CHECKED_IN: 'status.checked_in',
  NO_SHOW: 'status.no_show',
  COMPLETED: 'status.completed',
  ISSUED: 'status.issued',
  PAID: 'status.paid',
  PARTIALLY_PAID: 'status.partially_paid',
  DRAFT: 'status.draft',
  SENT: 'status.sent',
  OPEN: 'status.open',
  CLOSED: 'status.closed',
};

const PILL_CLASSES: Record<string, string> = {
  PENDING: 'badge-warning',
  DOCTOR_ACCEPTED: 'badge-success',
  DOCTOR_REJECTED: 'badge-danger',
  CANCELLED: 'badge-muted',
  RESCHEDULED: 'badge-info',
  CHECKED_IN: 'badge-info',
  NO_SHOW: 'badge-danger',
  COMPLETED: 'badge-success',
  ISSUED: 'badge-info',
  PAID: 'badge-success',
  PARTIALLY_PAID: 'badge-warning',
  DRAFT: 'badge-muted',
  SENT: 'badge-info',
  OPEN: 'badge-success',
  CLOSED: 'badge-muted',
};

export function statusLabel(status: string): string {
  const key = LABEL_KEYS[status];
  return key ? t(key) : status;
}

export function statusPillClass(status: string): string {
  return PILL_CLASSES[status] ?? 'badge-muted';
}
