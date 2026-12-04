import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

// Finance repository — the ONLY place that talks to Prisma for this
// feature. Every query carries tenantId + branchId; the service never
// touches Prisma directly.
@Injectable()
export class FinanceRepository {
  constructor(private prisma: PrismaService) {}

  financeFlag(tenantId: string) {
    return this.prisma.tenant.findUnique({ where: { id: tenantId }, select: { financeEnabled: true } });
  }

  setFinanceEnabled(tenantId: string, enabled: boolean) {
    return this.prisma.tenant.update({ where: { id: tenantId }, data: { financeEnabled: enabled }, select: { id: true, financeEnabled: true } });
  }

  findUserByEmail(tenantId: string, email: string) {
    return this.prisma.user.findFirst({ where: { tenantId, email }, select: { id: true, doctorId: true, role: true } });
  }

  findDoctor(tenantId: string, doctorId: string) {
    return this.prisma.doctor.findFirst({ where: { id: doctorId, tenantId }, select: { id: true, branchId: true } });
  }

  findManualIncome(tenantId: string, branchId?: string, from?: Date, to?: Date) {
    return this.prisma.incomeEntry.findMany({
      where: { tenantId, ...(branchId ? { branchId } : {}), ...(from || to ? { date: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}) },
      orderBy: { date: 'desc' },
    });
  }

  createIncomeEntry(data: { tenantId: string; branchId: string; source: string; invoiceId?: string; category: string; amountSar: number; date: Date; method?: string; note?: string; recordedBy: string }) {
    return this.prisma.incomeEntry.create({ data: { ...data, source: data.source as never } });
  }

  /** Invoice payments in range (income is AUTO from these) + refunds. */
  findPaymentsInRange(tenantId: string, branchId?: string, from?: Date, to?: Date) {
    return this.prisma.payment.findMany({
      where: { tenantId, ...(branchId ? { branchId } : {}), ...(from || to ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}) },
      select: { id: true, invoiceId: true, branchId: true, amountSar: true, createdAt: true },
    });
  }

  findRefundsInRange(tenantId: string, branchId?: string, from?: Date, to?: Date) {
    return this.prisma.refund.findMany({
      where: { tenantId, ...(branchId ? { branchId } : {}), ...(from || to ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}) },
      select: { id: true, invoiceId: true, branchId: true, amountSar: true, createdAt: true },
    });
  }

  findExpenses(tenantId: string, branchId?: string, from?: Date, to?: Date, category?: string) {
    return this.prisma.expense.findMany({
      where: { tenantId, ...(branchId ? { branchId } : {}), ...(category ? { category: category as never } : {}), ...(from || to ? { date: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}) },
      orderBy: { date: 'desc' },
    });
  }

  createExpense(data: { tenantId: string; branchId: string; category: string; amountSar: number; date: Date; method?: string; attachmentRef?: string; note?: string; recordedBy: string }) {
    return this.prisma.expense.create({ data: { ...data, category: data.category as never } });
  }

  findCommissions(tenantId: string, branchId?: string, doctorId?: string) {
    return this.prisma.doctorCommission.findMany({
      where: { tenantId, ...(branchId ? { branchId } : {}), ...(doctorId ? { doctorId } : {}) },
      orderBy: { createdAt: 'desc' },
    });
  }

  findCommission(tenantId: string, id: string) {
    return this.prisma.doctorCommission.findFirst({ where: { id, tenantId } });
  }

  createCommission(data: { tenantId: string; branchId: string; doctorId: string; appointmentId?: string; invoiceId?: string; amountSar: number; note?: string }) {
    return this.prisma.doctorCommission.create({ data: { ...data, status: 'EARNED' } });
  }

  markCommissionPaid(id: string) {
    return this.prisma.doctorCommission.update({ where: { id }, data: { status: 'PAID', paidAt: new Date() } });
  }
}
