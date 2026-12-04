import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

// Tenants service — dashboard branch list (Slice 5 polish): the
// dashboard pages need a branch dropdown (name + city), never a raw
// branch-id text input. Tenant-scoped by construction.
@Injectable()
export class TenantsService {
  constructor(private prisma: PrismaService) {}

  branches(tenantId: string) {
    return this.prisma.branch.findMany({
      where: { tenantId },
      select: { id: true, name: true, city: true, address: true, phone: true },
      orderBy: { name: 'asc' },
    });
  }
}
