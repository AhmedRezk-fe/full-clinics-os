import { describe, expect, it } from 'vitest';
import { overviewAr, overviewEn } from '../i18n/overview.i18n';
import { summarizeOverview } from '../hooks/use-overview';
import type { Appointment, Conversation, Invoice } from '@/lib/api';

describe('overview i18n', () => {
  it('ar and en keys match exactly', () => {
    expect(Object.keys(overviewAr).sort()).toEqual(Object.keys(overviewEn).sort());
    expect(Object.keys(overviewAr).length).toBeGreaterThan(0);
  });
  it('no empty translations', () => {
    for (const [k, v] of Object.entries({ ...overviewAr, ...overviewEn })) {
      expect(v.trim().length, k).toBeGreaterThan(0);
    }
  });
});

const appt = (over: Partial<Appointment>): Appointment => ({
  id: over.id ?? 'a1',
  startsAt: over.startsAt ?? '2026-12-04T10:00:00Z',
  endsAt: '2026-12-04T10:30:00Z',
  status: over.status ?? 'DOCTOR_ACCEPTED',
  sourceChannel: 'WHATSAPP',
  doctor: { name: 'د. سارة', specialty: 'أسنان' },
  service: { name: 'كشف عام', priceSar: 200 },
  patient: over.patient ?? { name: 'مريض', phone: '+966500000001' },
});
const inv = (totalSar: number, payments: { amountSar: number; createdAt: string }[]): Invoice => ({
  id: 'i1', number: 'INV-1', subtotalSar: totalSar, vatSar: 0, totalSar, status: 'ISSUED',
  sellerName: 'عيادة', patient: { name: 'مريض', phone: '+9665' }, lines: [],
  payments: payments.map((p, i) => ({ id: `p${i}`, method: 'CASH', provider: 'CASH', amountSar: p.amountSar, createdAt: p.createdAt })),
});
const conv = (status: string): Conversation => ({ id: `c-${status}`, channel: 'WHATSAPP', aiMode: 'AI_ACTIVE', status });

describe('summarizeOverview', () => {
  it('counts today/month revenue from payments and today list sorted', () => {
    const s = summarizeOverview(
      {
        bookings: [
          appt({ id: 'b1', startsAt: '2026-12-04T11:00:00Z', status: 'PENDING', patient: { name: 'أحمد', phone: '1' } }),
          appt({ id: 'b2', startsAt: '2026-12-04T09:00:00Z', status: 'DOCTOR_ACCEPTED', patient: { name: 'سارة', phone: '2' } }),
          appt({ id: 'b3', startsAt: '2026-12-03T09:00:00Z', status: 'NO_SHOW', patient: { name: 'أحمد', phone: '1' } }),
        ],
        invoices: [
          inv(230, [{ amountSar: 230, createdAt: '2026-12-04T12:00:00Z' }]),
          inv(200, [{ amountSar: 100, createdAt: '2026-12-01T12:00:00Z' }]),
        ],
        conversations: [conv('OPEN'), conv('CLOSED')],
      },
      '2026-12-04',
    );
    expect(s.todayBookings).toBe(2);
    expect(s.confirmedToday).toBe(1);
    expect(s.todayList[0].id).toBe('b2'); // sorted by time
    expect(s.revenueToday).toBe(230);
    expect(s.revenueMonth).toBe(330);
    expect(s.newPatientsMonth).toBe(2);
    expect(s.openConversations).toBe(1);
    expect(s.noShowRate).toBe(100); // 1 no-show of 1 finished this month
    expect(s.dailyRevenue14).toHaveLength(14);
    expect(s.dailyRevenue14.find((d) => d.date === '2026-12-04')?.amountSar).toBe(230);
    expect(s.unconfirmedCount).toBe(1);
    expect(s.unpaidCount).toBe(1); // second invoice: paid 100 of 200
    expect(s.unpaidAmountSar).toBe(100);
  });

  it('handles empty data without NaN', () => {
    const s = summarizeOverview({ bookings: [], invoices: [], conversations: [] }, '2026-12-04');
    expect(s.todayBookings).toBe(0);
    expect(s.noShowRate).toBe(0);
    expect(s.revenueToday).toBe(0);
    expect(s.dailyRevenue14).toHaveLength(14);
  });
});
