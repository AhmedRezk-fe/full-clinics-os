// Overview aggregation — pure function (unit-tested) + hook.
// Data comes from EXISTING endpoints only (no new backend endpoint):
// bookings, invoices (+ payments with createdAt), conversations.
// Revenue is counted from PAYMENTS (money actually received), not invoice
// totals. New patients = distinct patient ids in this month's bookings
// (stated in the UI note — there is no patients-createdAt endpoint yet).
import { useQuery } from '@tanstack/react-query';
import { api, type Appointment, type Conversation, type Invoice } from '@/lib/api';

export interface OverviewDayRevenue {
  date: string;
  amountSar: number;
}
export interface OverviewSummary {
  todayBookings: number;
  confirmedToday: number;
  revenueToday: number;
  revenueMonth: number;
  newPatientsMonth: number;
  openConversations: number;
  noShowRate: number;
  dailyRevenue14: OverviewDayRevenue[];
  todayList: Appointment[];
  recentConversations: Conversation[];
  unconfirmedCount: number;
  unpaidCount: number;
  unpaidAmountSar: number;
}

export function summarizeOverview(
  input: { bookings: Appointment[]; invoices: Invoice[]; conversations: Conversation[] },
  today: string,
): OverviewSummary {
  const month = today.slice(0, 7);
  const todayList = input.bookings
    .filter((b) => b.startsAt.slice(0, 10) === today)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const monthBookings = input.bookings.filter((b) => b.startsAt.slice(0, 7) === month);
  const confirmedToday = todayList.filter((b) => b.status === 'DOCTOR_ACCEPTED' || b.status === 'CHECKED_IN' || b.status === 'COMPLETED').length;
  const noShows = monthBookings.filter((b) => b.status === 'NO_SHOW').length;
  const finished = monthBookings.filter((b) => ['COMPLETED', 'NO_SHOW'].includes(b.status)).length;

  // Revenue from payments (createdAt + amountSar), last 14 days.
  const days: OverviewDayRevenue[] = [];
  const dayMs = 86400000;
  const todayDate = new Date(`${today}T00:00:00`);
  for (let i = 13; i >= 0; i--) {
    const d = new Date(todayDate.getTime() - i * dayMs);
    days.push({ date: d.toISOString().slice(0, 10), amountSar: 0 });
  }
  const byDay = new Map(days.map((d) => [d.date, d]));
  let revenueToday = 0;
  let revenueMonth = 0;
  for (const inv of input.invoices) {
    for (const p of inv.payments) {
      const d = (p.createdAt ?? '').slice(0, 10);
      if (d === today) revenueToday += p.amountSar;
      if (d.slice(0, 7) === month) revenueMonth += p.amountSar;
      const bucket = byDay.get(d);
      if (bucket) bucket.amountSar += p.amountSar;
    }
  }
  const unpaid = input.invoices.filter((inv) => {
    const paid = inv.payments.reduce((s, p) => s + p.amountSar, 0);
    return paid < inv.totalSar;
  });
  return {
    todayBookings: todayList.length,
    confirmedToday,
    revenueToday,
    revenueMonth,
    newPatientsMonth: new Set(monthBookings.map((b) => b.patient.name + '|' + b.patient.phone)).size,
    openConversations: input.conversations.filter((c) => c.status === 'OPEN').length,
    noShowRate: finished === 0 ? 0 : Math.round((noShows / finished) * 100),
    dailyRevenue14: days,
    todayList,
    recentConversations: input.conversations.slice(0, 5),
    unconfirmedCount: input.bookings.filter((b) => b.status === 'PENDING').length,
    unpaidCount: unpaid.length,
    unpaidAmountSar: unpaid.reduce((s, inv) => s + inv.totalSar - inv.payments.reduce((a, p) => a + p.amountSar, 0), 0),
  };
}

export function useOverview() {
  const today = new Date().toISOString().slice(0, 10);
  const bookings = useQuery({ queryKey: ['bookings'], queryFn: () => api.bookings() });
  const invoices = useQuery({ queryKey: ['invoices'], queryFn: () => api.invoices() });
  const conversations = useQuery({ queryKey: ['conversations'], queryFn: api.conversations });
  const isLoading = bookings.isLoading || invoices.isLoading || conversations.isLoading;
  const isError = bookings.isError || invoices.isError || conversations.isError;
  const summary =
    bookings.data && invoices.data && conversations.data
      ? summarizeOverview({ bookings: bookings.data, invoices: invoices.data, conversations: conversations.data }, today)
      : null;
  return { summary, isLoading, isError, today };
}
