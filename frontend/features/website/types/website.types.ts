// Website feature types — owned by this feature only.
// The single brand-color default. App code imports this constant —
// no hex color literal is written in any page or component.
export const DEFAULT_BRAND_COLOR = '#0B5FFF';

export interface PublicTenant {
  id: string; slug: string; name: string; locale: string;
  brandColor: string | null; logoUrl: string | null;
}
export interface PublicDoctor { id: string; name: string; specialty: string; branchId: string }
export interface PublicService { id: string; name: string; durationMin: number; priceSar: number; doctorId: string | null; branchId: string }
export interface PublicBranch { id: string; name: string; city: string }
export interface SiteSection { type: string; title?: string; subtitle?: string; text?: string }
export interface SitePage {
  id: string; slug: string; kind: string; title: string; body: SiteSection[];
  seoTitle?: string | null; seoDescription?: string | null; seoKeywords?: string | null; published: boolean;
}
export interface PublicBookingRequest {
  branchId: string; doctorId: string; serviceId: string; name: string; phone: string; startsAt: string;
}
export interface PublicBookingResult {
  id: string; status: string; startsAt: string; endsAt: string;
  doctor: { name: string; specialty: string }; service: { name: string; priceSar: number };
}
