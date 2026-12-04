import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { WebsiteRepository } from './website.repository';
import { ACTIVE_STATUSES, hasConflict } from '../../booking/booking.service';

// Clinic Website (public) — business logic only. No Prisma here; the
// repository owns every query. Research: Wittify Healthcare (Arabic-first
// booking/reschedule on WhatsApp, reminders with one-tap reschedule,
// staff handoff with full context, audit logging) + Saudi clinic needs
// (bilingual site, per-service pages, doctor profiles, short booking
// form, WhatsApp button, Google Map + hours + parking, insurance list,
// reviews, PDPL). Public reads are tenant-scoped by slug OR customDomain
// resolved server-side; a public request can NEVER see another tenant.

export interface PublicTenant {
  id: string; slug: string; name: string; locale: string;
  brandColor: string | null; logoUrl: string | null;
}
/** Strip a Tenant row down to the fields the public site may see.
 *  financeEnabled, customDomain and everything else never leave the server. */
export function pickPublicTenant(t: { id: string; slug: string; name: string; locale: string; brandColor: string | null; logoUrl: string | null }): PublicTenant {
  return { id: t.id, slug: t.slug, name: t.name, locale: t.locale, brandColor: t.brandColor, logoUrl: t.logoUrl };
}

@Injectable()
export class WebsiteService {
  constructor(private repo: WebsiteRepository) {}

  /** Resolve a clinic by its public slug or its custom domain. Returns
   *  null for unknown identifiers — the caller turns that into a 404. */
  async resolveTenant(identifier: string): Promise<PublicTenant | null> {
    const row = await this.repo.findTenantBySlugOrDomain(identifier);
    return row ? pickPublicTenant(row) : null;
  }

  private async mustResolve(identifier: string): Promise<PublicTenant> {
    const tenant = await this.resolveTenant(identifier);
    if (!tenant) throw new NotFoundException('clinic not found');
    return tenant;
  }

  publicDoctors(tenantId: string) {
    return this.repo.findDoctors(tenantId);
  }

  async publicDoctor(tenantId: string, id: string) {
    const row = await this.repo.findDoctor(tenantId, id);
    if (!row) throw new NotFoundException('doctor not found in this clinic');
    return row;
  }

  publicServices(tenantId: string) {
    return this.repo.findServices(tenantId);
  }

  async publicService(tenantId: string, id: string) {
    const row = await this.repo.findService(tenantId, id);
    if (!row) throw new NotFoundException('service not found in this clinic');
    return row;
  }

  publicBranches(tenantId: string) {
    return this.repo.findBranches(tenantId);
  }

  async publicBranch(tenantId: string, id: string) {
    const row = await this.repo.findBranch(tenantId, id);
    if (!row) throw new NotFoundException('branch not found in this clinic');
    return row;
  }

  /** Only published pages are public. Drafts never leak. */
  async publicPage(tenantId: string, slug: string) {
    const row = await this.repo.findPublishedPage(tenantId, slug);
    if (!row) throw new NotFoundException('page not found');
    return row;
  }

  listPages(tenantId: string) {
    return this.repo.listPages(tenantId);
  }

  createPage(tenantId: string, input: { slug: string; kind: string; title: string; body?: unknown; seoTitle?: string; seoDescription?: string; seoKeywords?: string }) {
    return this.repo.createPage(tenantId, { ...input, body: input.body ?? {} });
  }

  async updatePage(tenantId: string, id: string, input: { title?: string; body?: unknown; seoTitle?: string; seoDescription?: string; seoKeywords?: string; published?: boolean }) {
    const page = await this.repo.findPage(tenantId, id);
    if (!page) throw new NotFoundException('page not found in this tenant');
    return this.repo.updatePage(id, input);
  }

  branding(tenantId: string) {
    return this.repo.branding(tenantId);
  }

  updateBranding(tenantId: string, input: { brandColor?: string; logoUrl?: string; customDomain?: string | null }) {
    return this.repo.updateBranding(tenantId, input);
  }

  // ---- Public booking request (no auth) ----
  // Creates a PENDING appointment + the patient (looked up by phone within
  // this tenant). The doctor must still accept it (Slice 1 flow). Slot
  // conflicts are rejected exactly like dashboard bookings.
  // Follow-up (NOT in this slice): phone OTP verification + rate limiting
  // on this endpoint — today anyone who knows the slug can request a slot.
  async requestBooking(identifier: string, input: { branchId: string; doctorId: string; serviceId: string; name: string; phone: string; startsAt: string }) {
    const tenant = await this.mustResolve(identifier);
    const tenantId = tenant.id;
    const service = await this.repo.findService(tenantId, input.serviceId);
    if (!service) throw new NotFoundException('service not found in this clinic');
    const doctor = await this.repo.findDoctor(tenantId, input.doctorId);
    if (!doctor) throw new NotFoundException('doctor not found in this clinic');
    const branch = await this.repo.findBranch(tenantId, input.branchId);
    if (!branch) throw new NotFoundException('branch not found in this clinic');
    const startsAt = new Date(input.startsAt);
    if (Number.isNaN(startsAt.getTime())) throw new ConflictException('invalid time');
    const endsAt = new Date(startsAt.getTime() + service.durationMin * 60000);
    const busy = await this.repo.findAppointmentsForConflict(
      tenantId, input.doctorId,
      new Date(startsAt.getTime() - 86400000), new Date(startsAt.getTime() + 86400000),
      [...ACTIVE_STATUSES],
    );
    if (hasConflict(busy, startsAt, endsAt)) throw new ConflictException('doctor is already booked at this time');
    const patient = await this.repo.upsertPatientByPhone(tenantId, input.branchId, input.name, input.phone);
    return this.repo.createAppointment({ tenantId, branchId: input.branchId, doctorId: input.doctorId, serviceId: input.serviceId, patientId: patient.id, startsAt, endsAt });
  }
}
