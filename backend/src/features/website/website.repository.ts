import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

// Website repository — the ONLY place that talks to Prisma for this
// feature. Every query carries tenantId (and branchId where it applies);
// the service never touches Prisma directly.
const PUBLIC_TENANT_SELECT = { id: true, slug: true, name: true, locale: true, brandColor: true, logoUrl: true };

@Injectable()
export class WebsiteRepository {
  constructor(private prisma: PrismaService) {}

  findTenantBySlugOrDomain(identifier: string) {
    return this.prisma.tenant.findFirst({
      where: { OR: [{ slug: identifier }, { customDomain: identifier }] },
      select: PUBLIC_TENANT_SELECT,
    });
  }

  findDoctors(tenantId: string) {
    return this.prisma.doctor.findMany({
      where: { tenantId, active: true },
      select: { id: true, name: true, specialty: true, branchId: true },
      orderBy: { name: 'asc' },
    });
  }

  findDoctor(tenantId: string, id: string) {
    return this.prisma.doctor.findFirst({ where: { id, tenantId, active: true }, select: { id: true, name: true, specialty: true, branchId: true } });
  }

  findServices(tenantId: string) {
    return this.prisma.service.findMany({
      where: { tenantId, active: true },
      select: { id: true, name: true, durationMin: true, priceSar: true, doctorId: true, branchId: true },
      orderBy: { name: 'asc' },
    });
  }

  findService(tenantId: string, id: string) {
    return this.prisma.service.findFirst({ where: { id, tenantId, active: true }, select: { id: true, name: true, durationMin: true, priceSar: true, doctorId: true, branchId: true } });
  }

  findBranches(tenantId: string) {
    return this.prisma.branch.findMany({ where: { tenantId }, select: { id: true, name: true, city: true }, orderBy: { name: 'asc' } });
  }

  findBranch(tenantId: string, id: string) {
    return this.prisma.branch.findFirst({ where: { id, tenantId }, select: { id: true, name: true, city: true } });
  }

  findPublishedPage(tenantId: string, slug: string) {
    return this.prisma.page.findFirst({ where: { tenantId, slug, published: true } });
  }

  listPages(tenantId: string) {
    return this.prisma.page.findMany({ where: { tenantId }, orderBy: { slug: 'asc' } });
  }

  createPage(tenantId: string, input: { slug: string; kind: string; title: string; body: unknown; seoTitle?: string; seoDescription?: string; seoKeywords?: string }) {
    return this.prisma.page.create({
      data: { tenantId, slug: input.slug, kind: input.kind as never, title: input.title, body: input.body as never, seoTitle: input.seoTitle, seoDescription: input.seoDescription, seoKeywords: input.seoKeywords },
    });
  }

  findPage(tenantId: string, id: string) {
    return this.prisma.page.findFirst({ where: { id, tenantId } });
  }

  updatePage(id: string, input: { title?: string; body?: unknown; seoTitle?: string; seoDescription?: string; seoKeywords?: string; published?: boolean }) {
    return this.prisma.page.update({
      where: { id },
      data: { title: input.title, body: input.body as never, seoTitle: input.seoTitle, seoDescription: input.seoDescription, seoKeywords: input.seoKeywords, published: input.published },
    });
  }

  branding(tenantId: string) {
    return this.prisma.tenant.findUnique({ where: { id: tenantId }, select: { name: true, slug: true, locale: true, brandColor: true, logoUrl: true, customDomain: true } });
  }

  updateBranding(tenantId: string, input: { brandColor?: string; logoUrl?: string; customDomain?: string | null }) {
    return this.prisma.tenant.update({ where: { id: tenantId }, data: { brandColor: input.brandColor, logoUrl: input.logoUrl, customDomain: input.customDomain ?? undefined } });
  }

  findAppointmentsForConflict(tenantId: string, doctorId: string, from: Date, to: Date, statuses: string[]) {
    return this.prisma.appointment.findMany({
      where: { tenantId, doctorId, status: { in: statuses as never }, startsAt: { gte: from, lt: to } },
    });
  }

  upsertPatientByPhone(tenantId: string, branchId: string, name: string, phone: string) {
    return this.prisma.patient.upsert({
      where: { tenantId_phone: { tenantId, phone } },
      update: { name, branchId },
      create: { tenantId, branchId, name, phone },
    });
  }

  createAppointment(data: { tenantId: string; branchId: string; doctorId: string; serviceId: string; patientId: string; startsAt: Date; endsAt: Date }) {
    return this.prisma.appointment.create({
      data: { ...data, status: 'PENDING', sourceChannel: 'WEBSITE' },
      include: { doctor: true, service: true, patient: true },
    });
  }
}
