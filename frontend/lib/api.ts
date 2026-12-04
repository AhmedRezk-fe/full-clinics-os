// API layer — TanStack Query calls this; pages never call fetch directly.
// Feature folders (frontend/features/<feature>/api/) use the exported
// apiRequest — the shared fetch wrapper — never their own fetch.
const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) }, credentials: 'include' });
  if (!res.ok) throw new Error(`api ${res.status}: ${await res.text()}`);
  return res.json() as Promise<T>;
}

// Back-compat alias used by the legacy api object below.
const req = apiRequest;

export interface Appointment { id: string; startsAt: string; endsAt: string; status: string; sourceChannel: string; kind?: string; meetingLink?: string | null; telehealthConsentAt?: string | null; depositDueSar?: number; doctor: { name: string; specialty: string }; service: { name: string; priceSar: number; depositRequired?: boolean; depositAmountSar?: number | null; depositPct?: number | null }; patient: { name: string; phone: string } }
export interface Conversation { id: string; channel: string; aiMode: string; status: string; patient?: { name: string; phone: string } | null }
export interface ChatMessage { id: string; sender: string; senderName?: string; body: string; cardType?: string | null; cardData?: unknown; createdAt: string }
export interface InvoiceLine { description: string; quantity: number; unitPriceSar: number; amountSar: number }
export interface Payment { id: string; method: string; provider: string; amountSar: number; providerRef?: string | null; createdAt: string }
export interface Invoice { id: string; number: string; subtotalSar: number; vatSar: number; totalSar: number; status: string; sellerName: string; zatcaQr?: string | null; paymentLinkToken?: string | null; patient: { name: string; phone: string }; lines: InvoiceLine[]; payments: Payment[] }
export interface CampaignTemplate { id: string; name: string; category: string; language: string; body: string; metaApproved: boolean }
export interface Campaign { id: string; name: string; status: string; template: CampaignTemplate; segment?: { city?: string | null } | null }
export interface CampaignEstimate { campaignId: string; audienceCount: number; estimatedCostSar: number; currency: string; perMessageSar: number }
export interface CampaignFunnel { campaignId: string; name: string; status: string; sent: number; delivered: number; read: number; replied: number; booked: number; failed: number; costSar: number; revenueSar: number; costPerBookingSar: number | null }
export interface RevenueBySource { sourceChannel: string; bookings: number; revenueSar: number }
export interface Branch { id: string; name: string; city: string; address?: string | null; phone?: string | null }

export const api = {
  bookings: (branchId?: string) => req<Appointment[]>(`/bookings${branchId ? `?branchId=${branchId}` : ''}`),
  availability: (doctorId: string, date: string, durationMin: number) => req<{ date: string; slots: string[] }>(`/bookings/availability?doctorId=${doctorId}&date=${date}&durationMin=${durationMin}`),
  createBooking: (body: unknown) => req<Appointment>('/bookings', { method: 'POST', body: JSON.stringify(body) }),
  bookingAction: (id: string, action: string, body: unknown = {}) => req<Appointment>(`/bookings/${id}/${action}`, { method: 'POST', body: JSON.stringify(body) }),
  telehealthConsent: (id: string) => req<Appointment>(`/bookings/${id}/telehealth-consent`, { method: 'PATCH', body: JSON.stringify({}) }),
  conversations: () => req<Conversation[]>('/inbox/conversations'),
  messages: (id: string) => req<ChatMessage[]>(`/inbox/conversations/${id}/messages`),
  sendMessage: (id: string, body: unknown) => req<ChatMessage>(`/inbox/conversations/${id}/messages`, { method: 'POST', body: JSON.stringify(body) }),
  setAiMode: (id: string, aiMode: string) => req(`/inbox/conversations/${id}/ai-mode`, { method: 'POST', body: JSON.stringify({ aiMode }) }),
  invoices: (branchId?: string) => req<Invoice[]>(`/billing/invoices${branchId ? `?branchId=${branchId}` : ''}`),
  invoice: (id: string) => req<Invoice>(`/billing/invoices/${id}`),
  createInvoice: (body: unknown) => req<Invoice>('/billing/invoices', { method: 'POST', body: JSON.stringify(body) }),
  payInvoice: (id: string, payments: { method: string; amountSar: number }[]) => req<{ invoice: Invoice; payments: Payment[] }>(`/billing/invoices/${id}/payments`, { method: 'POST', body: JSON.stringify({ payments }) }),
  paymentLink: (id: string) => req<{ url: string; providerRef: string; provider: string }>(`/billing/invoices/${id}/payment-link`, { method: 'POST', body: JSON.stringify({}) }),
  refundPayment: (paymentId: string, body: { amountSar: number; reason: string }) => req(`/billing/payments/${paymentId}/refund`, { method: 'POST', body: JSON.stringify(body) }),
  revenueBySource: (branchId?: string) => req<RevenueBySource[]>(`/billing/analytics/revenue-by-source${branchId ? `?branchId=${branchId}` : ''}`),
  templates: () => req<CampaignTemplate[]>('/campaigns/templates'),
  createTemplate: (body: unknown) => req<CampaignTemplate>('/campaigns/templates', { method: 'POST', body: JSON.stringify(body) }),
  campaigns: (branchId?: string) => req<Campaign[]>(`/campaigns${branchId ? `?branchId=${branchId}` : ''}`),
  createCampaign: (body: unknown) => req<Campaign>('/campaigns', { method: 'POST', body: JSON.stringify(body) }),
  campaignEstimate: (id: string) => req<CampaignEstimate>(`/campaigns/${id}/estimate`),
  sendCampaign: (id: string) => req<Campaign>(`/campaigns/${id}/send`, { method: 'POST', body: JSON.stringify({}) }),
  campaignFunnel: (id: string) => req<CampaignFunnel>(`/campaigns/${id}/funnel`),
  // AI chat — via the BACKEND only (POST /api/v1/ai/chat, JWT). The frontend
  // never calls the AI service directly and never holds its token/URL.
  aiChat: (body: { message: string; patientId?: string; branchId?: string; channel?: string }) =>
    req<{ intent: unknown; executed: boolean; reason?: string; appointment?: unknown }>('/ai/chat', { method: 'POST', body: JSON.stringify(body) }),
  // Tenant branches (Slice 5) — dashboard dropdowns, never a raw id input.
  branches: () => req<Branch[]>('/tenants/branches'),
};
