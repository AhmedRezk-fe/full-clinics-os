import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

// Google repository — the ONLY place that talks to Prisma for this feature.
@Injectable()
export class GoogleRepository {
  constructor(private prisma: PrismaService) {}

  findTenant(tenantId: string) {
    return this.prisma.tenant.findUnique({ where: { id: tenantId }, select: { id: true, slug: true } });
  }

  findBranch(tenantId: string, id: string) {
    return this.prisma.branch.findFirst({ where: { id, tenantId }, select: { id: true, name: true, city: true, address: true, phone: true } });
  }

  findServices(tenantId: string) {
    return this.prisma.service.findMany({ where: { tenantId }, select: { name: true, priceSar: true } });
  }

  // ---- Connections ----
  upsertConnection(data: { tenantId: string; branchId: string; status: 'CONNECTED_MANUAL'; connectedAt: Date; profileName: string; placeId?: string; accountEmail?: string; address?: string; phone?: string; hours?: object }) {
    return this.prisma.googleConnection.upsert({
      where: { tenantId_branchId: { tenantId: data.tenantId, branchId: data.branchId } },
      create: data as never,
      update: { ...data } as never,
    });
  }
  findConnections(tenantId: string) {
    return this.prisma.googleConnection.findMany({ where: { tenantId }, orderBy: { updatedAt: 'desc' } });
  }
  findConnection(tenantId: string, id: string) {
    return this.prisma.googleConnection.findFirst({ where: { id, tenantId } });
  }
  findConnectionByBranch(tenantId: string, branchId: string) {
    return this.prisma.googleConnection.findFirst({ where: { tenantId, branchId } });
  }
  updateConnection(id: string, data: { profileName?: string; placeId?: string; accountEmail?: string; address?: string; phone?: string; hours?: object }) {
    return this.prisma.googleConnection.update({ where: { id }, data: data as never });
  }

  // ---- Sync runs ----
  createSyncRun(data: { tenantId: string; branchId: string; connectionId: string; status: 'COMPLETED' | 'FAILED' | 'NOT_CONNECTED' | 'PENDING'; fieldResults?: object; note?: string }) {
    return this.prisma.googleSyncRun.create({ data: { ...data, status: data.status as never, fieldResults: data.fieldResults as never } });
  }
  findSyncRuns(tenantId: string, branchId?: string) {
    return this.prisma.googleSyncRun.findMany({
      where: { tenantId, ...(branchId ? { connection: { branchId } } : {}) },
      include: { connection: { select: { branchId: true, profileName: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ---- Reviews ----
  createReview(data: { tenantId: string; branchId: string; reviewerName: string; rating: number; text?: string; reviewDate?: Date }) {
    return this.prisma.googleReview.create({ data: data as never });
  }
  findReviews(tenantId: string, branchId?: string) {
    return this.prisma.googleReview.findMany({ where: { tenantId, ...(branchId ? { branchId } : {}) }, orderBy: { createdAt: 'desc' } });
  }
  findReview(tenantId: string, id: string) {
    return this.prisma.googleReview.findFirst({ where: { id, tenantId } });
  }
  updateReview(id: string, data: { replyDraft: string }) {
    return this.prisma.googleReview.update({ where: { id }, data });
  }
}
