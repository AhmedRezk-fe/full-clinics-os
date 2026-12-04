// API layer — TanStack Query calls this; pages never call fetch directly.
const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) }, credentials: 'include' });
  if (!res.ok) throw new Error(`api ${res.status}: ${await res.text()}`);
  return res.json() as Promise<T>;
}

export interface Appointment { id: string; startsAt: string; endsAt: string; status: string; sourceChannel: string; doctor: { name: string; specialty: string }; service: { name: string; priceSar: number }; patient: { name: string; phone: string } }
export interface Conversation { id: string; channel: string; aiMode: string; status: string; patient?: { name: string; phone: string } | null }
export interface ChatMessage { id: string; sender: string; senderName?: string; body: string; cardType?: string | null; cardData?: unknown; createdAt: string }

export const api = {
  bookings: (branchId?: string) => req<Appointment[]>(`/bookings${branchId ? `?branchId=${branchId}` : ''}`),
  availability: (doctorId: string, date: string, durationMin: number) => req<{ date: string; slots: string[] }>(`/bookings/availability?doctorId=${doctorId}&date=${date}&durationMin=${durationMin}`),
  createBooking: (body: unknown) => req<Appointment>('/bookings', { method: 'POST', body: JSON.stringify(body) }),
  bookingAction: (id: string, action: string, body: unknown = {}) => req<Appointment>(`/bookings/${id}/${action}`, { method: 'POST', body: JSON.stringify(body) }),
  conversations: () => req<Conversation[]>('/inbox/conversations'),
  messages: (id: string) => req<ChatMessage[]>(`/inbox/conversations/${id}/messages`),
  sendMessage: (id: string, body: unknown) => req<ChatMessage>(`/inbox/conversations/${id}/messages`, { method: 'POST', body: JSON.stringify(body) }),
  setAiMode: (id: string, aiMode: string) => req(`/inbox/conversations/${id}/ai-mode`, { method: 'POST', body: JSON.stringify({ aiMode }) }),
};
