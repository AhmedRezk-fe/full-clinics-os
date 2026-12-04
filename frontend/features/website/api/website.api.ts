// Website feature API — Backend calls only (via shared apiRequest).
// No fetch here, no UI here. Public endpoints need no auth.
import { apiRequest } from '@/lib/api';
import type { PublicBookingRequest, PublicBookingResult, PublicBranch, PublicDoctor, PublicService, PublicTenant, SitePage } from '../types/website.types';

export const websiteApi = {
  site: (slug: string) => apiRequest<PublicTenant>(`/public/${encodeURIComponent(slug)}`),
  doctors: (slug: string) => apiRequest<PublicDoctor[]>(`/public/${encodeURIComponent(slug)}/doctors`),
  doctor: (slug: string, id: string) => apiRequest<PublicDoctor>(`/public/${encodeURIComponent(slug)}/doctors/${id}`),
  services: (slug: string) => apiRequest<PublicService[]>(`/public/${encodeURIComponent(slug)}/services`),
  service: (slug: string, id: string) => apiRequest<PublicService>(`/public/${encodeURIComponent(slug)}/services/${id}`),
  branches: (slug: string) => apiRequest<PublicBranch[]>(`/public/${encodeURIComponent(slug)}/branches`),
  branch: (slug: string, id: string) => apiRequest<PublicBranch>(`/public/${encodeURIComponent(slug)}/branches/${id}`),
  page: (slug: string, pageSlug: string) => apiRequest<SitePage>(`/public/${encodeURIComponent(slug)}/pages/${encodeURIComponent(pageSlug)}`),
  requestBooking: (slug: string, body: PublicBookingRequest) =>
    apiRequest<PublicBookingResult>(`/public/${encodeURIComponent(slug)}/bookings`, { method: 'POST', body: JSON.stringify(body) }),
};
