// Server-only fetch helpers for clinic-site pages (App Router server
// components). Uses the single public URL (NEXT_PUBLIC_API_URL) — no
// token, no AI URL, no credentials. Returns null on any failure so a
// page can render its fallback instead of crashing the build.
import type { PublicBranch, PublicDoctor, PublicService, PublicTenant, SitePage } from '../types/website.types';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${BASE}${path}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const fetchPublicSite = (slug: string) => get<PublicTenant>(`/public/${encodeURIComponent(slug)}`);
export const fetchPublicDoctors = (slug: string) => get<PublicDoctor[]>(`/public/${encodeURIComponent(slug)}/doctors`);
export const fetchPublicDoctor = (slug: string, id: string) => get<PublicDoctor>(`/public/${encodeURIComponent(slug)}/doctors/${id}`);
export const fetchPublicServices = (slug: string) => get<PublicService[]>(`/public/${encodeURIComponent(slug)}/services`);
export const fetchPublicService = (slug: string, id: string) => get<PublicService>(`/public/${encodeURIComponent(slug)}/services/${id}`);
export const fetchPublicBranches = (slug: string) => get<PublicBranch[]>(`/public/${encodeURIComponent(slug)}/branches`);
export const fetchPublicBranch = (slug: string, id: string) => get<PublicBranch>(`/public/${encodeURIComponent(slug)}/branches/${id}`);
export const fetchPublicPage = (slug: string, pageSlug: string) => get<SitePage>(`/public/${encodeURIComponent(slug)}/pages/${encodeURIComponent(pageSlug)}`);
