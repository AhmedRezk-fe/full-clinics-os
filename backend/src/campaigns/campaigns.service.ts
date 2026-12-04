import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { tenantScope } from '../booking/booking.service';

// Pure helpers — unit-tested without a DB (see campaigns.service.spec.ts).
export const WHATSAPP_MARKETING_COST_SAR = 0.216; // Meta Saudi marketing rate, per message.
export const WHATSAPP_COST_MILLI_SAR = 216;
export function estimateCampaignCost(audienceCount: number): { audienceCount: number; estimatedCostSar: number; currency: string } {
  return { audienceCount, estimatedCostSar: Math.round(audienceCount * WHATSAPP_MARKETING_COST_SAR * 100) / 100, currency: 'SAR' };
}
export interface AudiencePatient { marketingConsent: boolean; marketingOptOutAt: Date | null; city?: string | null; language?: string | null; locale?: string | null; lastVisitAt?: Date | null }
/** Consent gate: ONLY patients with marketingConsent=true and no opt-out.
 *  One opt-out or missing consent removes the patient — no exceptions. */
export function eligibleForCampaign(p: AudiencePatient, segment: { city?: string | null; language?: string | null; lastVisitFrom?: Date | null; lastVisitTo?: Date | null }): boolean {
  if (!p.marketingConsent) return false;
  if (p.marketingOptOutAt) return false;
  if (segment.city && p.city !== segment.city) return false;
  const lang = p.language ?? p.locale ?? null;
  if (segment.language && lang !== segment.language) return false;
  if (segment.lastVisitFrom && (!p.lastVisitAt || p.lastVisitAt < segment.lastVisitFrom)) return false;
  if (segment.lastVisitTo && (!p.lastVisitAt || p.lastVisitAt > segment.lastVisitTo)) return false;
  return true;
}

// Campaigns: Meta-approved templates, consent-gated audiences, funnel
// (sent → delivered → read → replied → booked → revenue). Delivery itself
// is a stub in this slice — events are recorded, no real WhatsApp send.
@Injectable()
export class CampaignsService {
  constructor(private prisma: PrismaService) {}

  createTemplate(tenantId: string, input: { name: string; category?: string; language?: string; body: string }) {
    return this.prisma.campaignTemplate.create({
      data: { tenantId, name: input.name, category: (input.category as never) ?? 'MARKETING', language: input.language ?? 'ar-SA', body: input.body },
    });
  }
  listTemplates(tenantId: string) {
    return this.prisma.campaignTemplate.findMany({ where: { tenantId }, orderBy: { createdAt: 'desc' } });
  }
  async approveTemplate(tenantId: string, id: string) {
    const tpl = await this.prisma.campaignTemplate.findFirst({ where: { id, tenantId } });
    if (!tpl) throw new NotFoundException('template not found in this tenant');
    // NOTE: real Meta approval happens in Meta Business Manager, outside
    // this app. This flag records that approval; it is NOT Meta itself.
    return this.prisma.campaignTemplate.update({ where: { id }, data: { metaApproved: true } });
  }

  async createCampaign(tenantId: string, input: {
    branchId: string; templateId: string; name: string; scheduledAt?: string;
    segment?: { specialty?: string; doctorId?: string; serviceId?: string; city?: string; language?: string; lastVisitFrom?: string; lastVisitTo?: string };
  }) {
    const tpl = await this.prisma.campaignTemplate.findFirst({ where: { id: input.templateId, tenantId } });
    if (!tpl) throw new NotFoundException('template not found in this tenant');
    return this.prisma.campaign.create({
      data: {
        tenantId, branchId: input.branchId, templateId: input.templateId, name: input.name,
        scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
        segment: input.segment ? {
          create: {
            tenantId, specialty: input.segment.specialty, doctorId: input.segment.doctorId, serviceId: input.segment.serviceId,
            city: input.segment.city, language: input.segment.language,
            lastVisitFrom: input.segment.lastVisitFrom ? new Date(input.segment.lastVisitFrom) : null,
            lastVisitTo: input.segment.lastVisitTo ? new Date(input.segment.lastVisitTo) : null,
          },
        } : undefined,
      },
      include: { segment: true, template: true },
    });
  }

  listCampaigns(tenantId: string, branchId?: string) {
    return this.prisma.campaign.findMany({
      where: { ...tenantScope(tenantId, branchId) },
      include: { template: true, segment: true, _count: { select: { events: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  private async mustOwnCampaign(tenantId: string, id: string) {
    const c = await this.prisma.campaign.findFirst({ where: { id, tenantId }, include: { template: true, segment: true } });
    if (!c) throw new NotFoundException('campaign not found in this tenant');
    return c;
  }

  /** Shared audience: the SAME consent-gated, segment-filtered patient list
   *  is used for the preview AND for sending — preview can never promise
   *  patients that sending would not reach (or vice versa). */
  private async audiencePatients(tenantId: string, campaign: Awaited<ReturnType<CampaignsService['mustOwnCampaign']>>) {
    const seg = campaign.segment;
    interface AudienceRow extends AudiencePatient {
      id: string;
      appointments: { doctorId?: string | null; serviceId?: string | null; doctor?: { specialty?: string | null } | null }[];
    }
    const patients: AudienceRow[] = await this.prisma.patient.findMany({
      where: {
        tenantId, branchId: campaign.branchId, marketingConsent: true, marketingOptOutAt: null,
        ...(seg?.city ? { city: seg.city } : {}),
        ...(seg?.language ? { locale: seg.language } : {}),
        ...(seg?.lastVisitFrom || seg?.lastVisitTo ? { lastVisitAt: { ...(seg.lastVisitFrom ? { gte: seg.lastVisitFrom } : {}), ...(seg.lastVisitTo ? { lte: seg.lastVisitTo } : {}) } } : {}),
      },
      include: { appointments: { select: { doctorId: true, serviceId: true, doctor: { select: { specialty: true } } } } },
    });
    return patients.filter((p) => {
      if (seg?.doctorId && !p.appointments.some((a: { doctorId?: string | null }) => a.doctorId === seg.doctorId)) return false;
      if (seg?.serviceId && !p.appointments.some((a: { serviceId?: string | null }) => a.serviceId === seg.serviceId)) return false;
      if (seg?.specialty && !p.appointments.some((a: { doctor?: { specialty?: string | null } | null }) => a.doctor?.specialty === seg.specialty)) return false;
      return eligibleForCampaign({ marketingConsent: p.marketingConsent, marketingOptOutAt: p.marketingOptOutAt, city: p.city, locale: p.locale, lastVisitAt: p.lastVisitAt }, {
        city: seg?.city ?? null, language: seg?.language ?? null,
        lastVisitFrom: seg?.lastVisitFrom ?? null, lastVisitTo: seg?.lastVisitTo ?? null,
      });
    });
  }

  /** Audience preview: count + estimated cost, BEFORE sending. Consent gate
   *  is applied in the DB query (marketingConsent=true, optOut null) and
   *  again by eligibleForCampaign() — a patient must pass both. */
  async estimateAudience(tenantId: string, campaignId: string) {
    const campaign = await this.mustOwnCampaign(tenantId, campaignId);
    const eligible = await this.audiencePatients(tenantId, campaign);
    return { campaignId, ...estimateCampaignCost(eligible.length), perMessageSar: WHATSAPP_MARKETING_COST_SAR };
  }

  /** Send: MARKETING campaigns need a Meta-approved template. Events are
   *  recorded as SENT (stub delivery — no real WhatsApp API wiring yet).
   *  Throttling / real delivery is a later slice. */
  async sendCampaign(tenantId: string, campaignId: string) {
    const campaign = await this.mustOwnCampaign(tenantId, campaignId);
    if (campaign.status !== 'DRAFT' && campaign.status !== 'APPROVED' && campaign.status !== 'SCHEDULED') {
      throw new ConflictException(`campaign in status ${campaign.status} cannot be sent`);
    }
    if (campaign.template.category === 'MARKETING' && !campaign.template.metaApproved) {
      throw new ConflictException('marketing template is not Meta-approved yet');
    }
    const eligible = await this.audiencePatients(tenantId, campaign);
    const ids = eligible.map((p: { id: string }) => p.id);
    await this.prisma.campaign.update({ where: { id: campaignId }, data: { status: 'SENDING' as never } });
    for (const patientId of ids) {
      await this.prisma.campaignEvent.create({ data: { tenantId, campaignId, patientId, type: 'SENT', costMilliSar: WHATSAPP_COST_MILLI_SAR } });
    }
    return this.prisma.campaign.update({ where: { id: campaignId }, data: { status: 'SENT' as never } });
  }

  async recordEvent(tenantId: string, campaignId: string, patientId: string, type: string) {
    const campaign = await this.mustOwnCampaign(tenantId, campaignId);
    const patient = await this.prisma.patient.findFirst({ where: { id: patientId, tenantId } });
    if (!patient) throw new NotFoundException('patient not found in this tenant');
    return this.prisma.campaignEvent.create({ data: { tenantId, campaignId: campaign.id, patientId, type: type as never, costMilliSar: 0 } });
  }

  /** Funnel: sent → delivered → read → replied → booked, plus revenue
   *  (last-touch: invoices of appointments whose patient has a BOOKED event
   *  for this campaign). */
  async funnel(tenantId: string, campaignId: string) {
    const campaign = await this.mustOwnCampaign(tenantId, campaignId);
    const events = await this.prisma.campaignEvent.findMany({ where: { tenantId, campaignId } });
    const count = (t: string) => events.filter((e: { type: string }) => e.type === t).length;
    const bookedPatientIds = [...new Set(events.filter((e: { type: string }) => e.type === 'BOOKED').map((e: { patientId: string }) => e.patientId))];
    let revenueSar = 0;
    if (bookedPatientIds.length > 0) {
      const invoices = await this.prisma.invoice.findMany({
        where: { tenantId, patientId: { in: bookedPatientIds }, status: { in: ['PAID', 'PARTIALLY_PAID'] as never } },
        include: { payments: true },
      });
      revenueSar = invoices.reduce((s: number, inv: { payments: { amountSar: number }[] }) => s + inv.payments.reduce((a: number, p: { amountSar: number }) => a + p.amountSar, 0), 0);
    }
    const sent = count('SENT');
    return {
      campaignId: campaign.id, name: campaign.name, status: campaign.status,
      sent, delivered: count('DELIVERED'), read: count('READ'), replied: count('REPLIED'), booked: count('BOOKED'), failed: count('FAILED'),
      costSar: Math.round((sent * WHATSAPP_MARKETING_COST_SAR) * 100) / 100,
      revenueSar, costPerBookingSar: count('BOOKED') > 0 ? Math.round((sent * WHATSAPP_MARKETING_COST_SAR / count('BOOKED')) * 100) / 100 : null,
    };
  }
}
