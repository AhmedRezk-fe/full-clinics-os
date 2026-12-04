import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { GoogleRepository } from './google.repository';

// Google — Business Profile sync + Reserve with Google readiness.
//
// RESERVE WITH GOOGLE (researched, actions.google.com): a clinic cannot
// connect directly. Booking runs through a Google-approved scheduling
// partner (onboarded via Google Actions Center). What CLADE does —
// honestly — is readiness: NAP consistency, Google-compliant service
// names, booking deep links (action links) + BookAction structured data
// on the clinic website, and the checklist that shows exactly what is
// still needed (partner onboarding). We NEVER claim live Reserve booking.
//
// GOOGLE BUSINESS PROFILE API: needs the clinic's Google Cloud project
// (GBP API enabled + OAuth consent). Until then the connect endpoint
// reports PENDING_CONFIG, and a connection can be registered manually
// (status CONNECTED_MANUAL) so NAP sync runs can compare the branch
// against the profile the clinic published in GBP — the comparison is
// real, the live API call is not yet wired.

// ---- Pure helpers (unit-tested) ----

export interface NameIssue { rule: string; detail: string }
/**
 * Google service-name rules: proper capitalization, no emojis, no URLs /
 * emails / phone numbers, no promotional content; the name must reflect
 * the service. Returns every violated rule (empty = compliant).
 */
export function checkGoogleServiceName(name: string): NameIssue[] {
  const issues: NameIssue[] = [];
  const trimmed = name.trim();
  if (trimmed.length < 3) issues.push({ rule: 'too_short', detail: 'service name is too short to reflect the service' });
  // Emoji / pictographs.
  if (/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(trimmed)) issues.push({ rule: 'emoji', detail: 'service names must not contain emojis' });
  if (/https?:\/\/|www\./i.test(trimmed)) issues.push({ rule: 'url', detail: 'service names must not contain URLs' });
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(trimmed)) issues.push({ rule: 'email', detail: 'service names must not contain email addresses' });
  if (/(?:\+?\d[\d\s-]{6,}\d)/.test(trimmed)) issues.push({ rule: 'phone', detail: 'service names must not contain phone numbers' });
  if (/خصم|عرض|مجاني|تخفيض|تنزيل|discount|free|offer|promo|sale/i.test(trimmed)) issues.push({ rule: 'promotional', detail: 'service names must not contain promotional content' });
  if (/ر\.?س|SAR|\$|€|£/.test(trimmed)) issues.push({ rule: 'price', detail: 'service names must not contain prices' });
  // ALL-CAPS Latin names (proper capitalization required).
  const latin = trimmed.replace(/[^A-Za-z\s]/g, '');
  if (latin.length >= 4 && latin === latin.toUpperCase() && /[A-Z]/.test(latin)) {
    issues.push({ rule: 'all_caps', detail: 'service names must use proper capitalization, not all caps' });
  }
  return issues;
}

export interface NapFieldResult { field: string; branch: string | null; profile: string | null; state: 'MATCH' | 'MISMATCH' | 'NOT_SET'; match: boolean }
/** NAP (name/address/phone) consistency per field. NOT_SET when either
 * side is missing — a gap to fill, not a mismatch. */
export function napCompare(branch: { name: string; address?: string | null; phone?: string | null }, profile: { name: string; address?: string | null; phone?: string | null }): NapFieldResult[] {
  const norm = (v: string | null | undefined) => (v ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
  const fields: { field: string; branch: string | null; profile: string | null }[] = [
    { field: 'name', branch: branch.name, profile: profile.name },
    { field: 'address', branch: branch.address ?? null, profile: profile.address ?? null },
    { field: 'phone', branch: branch.phone ?? null, profile: profile.phone ?? null },
  ];
  return fields.map((f) => {
    const b = norm(f.branch);
    const p = norm(f.profile);
    const state = b === '' || p === '' ? 'NOT_SET' : b === p ? 'MATCH' : 'MISMATCH';
    return { ...f, state, match: state === 'MATCH' };
  });
}

/** Public booking deep link — the "action link" GBP points at. */
export function bookingDeepLink(slug: string, branchId: string): string {
  return `/clinic/${slug}/booking?branchId=${branchId}`;
}

export interface ReadinessItem { key: string; label: string; passed: boolean; detail: string }
export function reserveReadiness(input: {
  connected: boolean;
  napMatch: boolean;
  services: { name: string }[];
  servicesWithPrice: number;
  slug: string | null;
  branchId: string;
}): { items: ReadinessItem[]; ready: boolean } {
  const badNames = input.services.flatMap((s) => checkGoogleServiceName(s.name).map((i) => `${s.name}: ${i.detail}`));
  const items: ReadinessItem[] = [
    { key: 'gbp_connected', label: 'Google Business Profile connected', passed: input.connected, detail: input.connected ? 'profile connected' : 'connect the branch GBP profile first (OAuth)' },
    { key: 'nap_matches', label: 'Name / address / phone match GBP', passed: input.napMatch, detail: input.napMatch ? 'NAP matches the published profile' : 'NAP differs from the published profile — fix it before Reserve' },
    { key: 'services_compliant', label: 'Service names follow Google rules', passed: badNames.length === 0 && input.services.length > 0, detail: badNames.length ? badNames.slice(0, 3).join('; ') : `${input.services.length} services checked` },
    { key: 'booking_page', label: 'Booking page per location (one domain)', passed: !!input.slug, detail: input.slug ? bookingDeepLink(input.slug, input.branchId) : 'clinic website slug is missing' },
    { key: 'price_upfront', label: 'Prices shown up front', passed: input.servicesWithPrice > 0 && input.servicesWithPrice === input.services.length, detail: `${input.servicesWithPrice}/${input.services.length} services have a price` },
    { key: 'no_login_wall', label: 'No login or payment wall before the first booking step', passed: true, detail: 'the clinic booking flow takes the patient straight to time selection, no account required' },
    { key: 'actions_center', label: 'Scheduling partner onboarded in Google Actions Center', passed: false, detail: 'Reserve with Google needs a Google-approved scheduling partner — not started; action links + readiness are done, live Reserve booking is not claimed' },
  ];
  return { items, ready: items.every((i) => i.passed) };
}

const MUTATE_ROLES = ['OWNER', 'ADMIN', 'MANAGER'];

@Injectable()
export class GoogleService {
  constructor(private repo: GoogleRepository) {}

  private requireMutate(role: string) {
    if (!MUTATE_ROLES.includes(role)) throw new ForbiddenException('only owner/admin/manager can manage Google connections');
  }

  /** Where the OAuth connect stands. Real OAuth needs the clinic's
   * Google Cloud project (GBP API + consent screen) — until then
   * PENDING_CONFIG with no URL. */
  connectStatus(tenantId: string, branchId: string) {
    const configured = !!process.env.GBP_CLIENT_ID;
    return {
      tenantId, branchId, configured,
      status: configured ? 'READY_TO_CONNECT' : 'PENDING_CONFIG',
      oauthUrl: configured
        ? `https://accounts.google.com/o/oauth2/v2/auth?client_id=${process.env.GBP_CLIENT_ID}&redirect_uri=${encodeURIComponent(process.env.GBP_REDIRECT_URI ?? '')}&response_type=code&scope=${encodeURIComponent('https://www.googleapis.com/auth/business.manage')}&access_type=offline`
        : null,
      note: configured
        ? 'OAuth is configured — connect opens Google sign-in (no credentials typed into CLADE).'
        : 'Google Business Profile API is not configured yet: the clinic needs a Google Cloud project with the Business Profile API enabled and an OAuth consent screen. Until then, register the profile manually below.',
    };
  }

  async registerConnection(tenantId: string, input: { branchId: string; profileName: string; placeId?: string; accountEmail?: string; address?: string; phone?: string; hours?: Record<string, string> }, role: string) {
    this.requireMutate(role);
    const branch = await this.repo.findBranch(tenantId, input.branchId);
    if (!branch) throw new NotFoundException('branch not found in this tenant');
    return this.repo.upsertConnection({
      tenantId, branchId: input.branchId,
      status: 'CONNECTED_MANUAL', connectedAt: new Date(),
      profileName: input.profileName, placeId: input.placeId,
      accountEmail: input.accountEmail, address: input.address,
      phone: input.phone, hours: input.hours as never,
    });
  }

  async listConnections(tenantId: string) {
    return this.repo.findConnections(tenantId);
  }

  async updateConnection(tenantId: string, id: string, input: { profileName?: string; placeId?: string; accountEmail?: string; address?: string; phone?: string; hours?: Record<string, string> }, role: string) {
    this.requireMutate(role);
    const row = await this.repo.findConnection(tenantId, id);
    if (!row) throw new NotFoundException('connection not found in this tenant');
    return this.repo.updateConnection(id, { ...input, hours: input.hours as never });
  }

  /** Sync run — compares the branch's NAP against the registered
   * profile. With a manual connection this is a comparison, NOT a live
   * GBP API call; the run says so in its note. */
  async runSync(tenantId: string, input: { branchId: string; note?: string }, role: string) {
    this.requireMutate(role);
    const branch = await this.repo.findBranch(tenantId, input.branchId);
    if (!branch) throw new NotFoundException('branch not found in this tenant');
    const connection = await this.repo.findConnectionByBranch(tenantId, input.branchId);
    if (!connection) throw new NotFoundException('no Google connection registered for this branch');
    if (connection.status === 'DISCONNECTED') {
      return this.repo.createSyncRun({
        tenantId, branchId: input.branchId, connectionId: connection.id, status: 'NOT_CONNECTED',
        note: 'connection is disconnected — reconnect before syncing',
      });
    }
    const fields = napCompare(
      { name: branch.name, address: branch.address ?? branch.city, phone: branch.phone ?? null },
      { name: connection.profileName ?? '', address: connection.address ?? null, phone: connection.phone ?? null },
    );
    const mismatches = fields.filter((f) => f.state === 'MISMATCH');
    const notSet = fields.filter((f) => f.state === 'NOT_SET');
    return this.repo.createSyncRun({
      tenantId, branchId: input.branchId, connectionId: connection.id,
      status: 'COMPLETED',
      fieldResults: fields as never,
      note: connection.status === 'CONNECTED_MANUAL'
        ? `manual NAP comparison against the registered profile — not a live GBP API call (API not wired yet). ${mismatches.length} mismatch(es), ${notSet.length} field(s) not set.`
        : (input.note ?? `NAP sync: ${mismatches.length === 0 ? 'all fields match' : `${mismatches.length} field(s) differ`}`),
    });
  }

  async listSyncRuns(tenantId: string, branchId?: string) {
    return this.repo.findSyncRuns(tenantId, branchId);
  }

  // ---- Reviews ----
  async addReview(tenantId: string, input: { branchId: string; reviewerName: string; rating: number; text?: string; reviewDate?: string }, role: string) {
    this.requireMutate(role);
    const branch = await this.repo.findBranch(tenantId, input.branchId);
    if (!branch) throw new NotFoundException('branch not found in this tenant');
    return this.repo.createReview({
      tenantId, branchId: input.branchId, reviewerName: input.reviewerName,
      rating: input.rating, text: input.text,
      reviewDate: input.reviewDate ? new Date(input.reviewDate) : undefined,
    });
  }

  async listReviews(tenantId: string, branchId?: string) {
    return this.repo.findReviews(tenantId, branchId);
  }

  async draftReply(tenantId: string, id: string, input: { reply: string }, role: string) {
    this.requireMutate(role);
    const row = await this.repo.findReview(tenantId, id);
    if (!row) throw new NotFoundException('review not found in this tenant');
    // Draft only — the reply is NOT posted to Google until the live API is wired.
    return this.repo.updateReview(id, { replyDraft: input.reply });
  }

  // ---- Reserve readiness ----
  async readiness(tenantId: string, branchId: string) {
    const branch = await this.repo.findBranch(tenantId, branchId);
    if (!branch) throw new NotFoundException('branch not found in this tenant');
    const connection = await this.repo.findConnectionByBranch(tenantId, branchId);
    const tenant = await this.repo.findTenant(tenantId);
    const services = await this.repo.findServices(tenantId);
    const nap = connection
      ? napCompare(
          { name: branch.name, address: branch.address ?? branch.city, phone: branch.phone ?? null },
          { name: connection.profileName ?? '', address: connection.address ?? null, phone: connection.phone ?? null },
        )
      : [];
    const out = reserveReadiness({
      connected: !!connection && connection.status !== 'DISCONNECTED',
      napMatch: nap.length > 0 && nap.every((f) => f.match),
      services,
      servicesWithPrice: services.filter((s) => s.priceSar > 0).length,
      slug: tenant?.slug ?? null,
      branchId,
    });
    return {
      branchId, slug: tenant?.slug ?? null,
      bookingDeepLink: tenant?.slug ? bookingDeepLink(tenant.slug, branchId) : null,
      nap,
      ...out,
      note: 'Readiness only. Live Reserve with Google booking needs a Google-approved scheduling partner via Actions Center — CLADE does not claim it.',
    };
  }
}
