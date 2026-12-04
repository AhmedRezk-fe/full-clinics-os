import { buildReminderMessage, reminderTimes, shouldRecoverNoShow } from './reminders.service';

// Unit tests — no DB needed. Run: npx jest reminders.service.spec.ts
describe('reminder schedule (24h + 2h before)', () => {
  it('schedules one reminder 24h before and one 2h before the appointment', () => {
    const startsAt = new Date('2026-12-07T10:00:00Z');
    const times = reminderTimes(startsAt);
    expect(times).toHaveLength(2);
    expect(times[0]).toEqual({ type: 'REMINDER_24H', scheduledFor: new Date('2026-12-06T10:00:00Z') });
    expect(times[1]).toEqual({ type: 'REMINDER_2H', scheduledFor: new Date('2026-12-07T08:00:00Z') });
  });
  it('builds an Arabic reminder with confirm/reschedule reply options', () => {
    const msg = buildReminderMessage('أحمد', 'كشف عام', new Date('2026-12-07T10:00:00Z'));
    expect(msg).toContain('أحمد');
    expect(msg).toContain('كشف عام');
    expect(msg).toContain('1 للتأكيد');
    expect(msg).toContain('2 لتغيير الموعد');
  });
});

describe('no-show recovery', () => {
  const startsAt = new Date('2026-12-07T10:00:00Z');
  it('is not sent before 2h after the missed appointment', () => {
    expect(shouldRecoverNoShow(startsAt, new Date('2026-12-07T11:00:00Z'), false)).toBe(false);
  });
  it('is sent 2h after, and only once', () => {
    expect(shouldRecoverNoShow(startsAt, new Date('2026-12-07T12:00:00Z'), false)).toBe(true);
    expect(shouldRecoverNoShow(startsAt, new Date('2026-12-07T12:00:00Z'), true)).toBe(false);
  });
});
