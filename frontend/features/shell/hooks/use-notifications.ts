// Shell hook — notification data for the Topbar. Hooks own the data
// fetching (useQuery); components stay UI-only (architecture rule).
// Counts are REAL: open conversations + today's PENDING bookings.
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function useNotifications() {
  const { data: conversations = [] } = useQuery({ queryKey: ['conversations'], queryFn: api.conversations });
  const { data: bookings = [] } = useQuery({ queryKey: ['bookings'], queryFn: () => api.bookings() });
  const today = new Date().toISOString().slice(0, 10);
  const pendingToday = bookings.filter((b) => b.status === 'PENDING' && b.startsAt.slice(0, 10) === today);
  const openConvs = conversations.filter((c) => c.status === 'OPEN');
  return { pendingToday, openConvs, notifCount: pendingToday.length + openConvs.length };
}
