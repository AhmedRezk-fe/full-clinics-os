import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { BillingService } from './billing.service';
import { TenantGuard } from '../common/tenant.guard';

const lineDto = z.object({ description: z.string().min(1).max(300), quantity: z.number().int().min(1).optional(), unitPriceSar: z.number().int().min(0) });
const createInvoiceDto = z.object({
  branchId: z.string(), patientId: z.string(), appointmentId: z.string().optional(),
  sellerName: z.string().min(1), sellerVatNumber: z.string().optional(), buyerName: z.string().optional(),
  notes: z.string().max(500).optional(), lines: z.array(lineDto).min(1),
});
const paymentPartDto = z.object({
  method: z.enum(['CASH', 'MADA', 'VISA', 'MASTERCARD', 'APPLE_PAY', 'STC_PAY']),
  amountSar: z.number().int().positive(), paidBy: z.string().optional(),
});
const refundDto = z.object({ amountSar: z.number().int().positive(), reason: z.string().min(1).max(300) });

@Controller('billing')
@UseGuards(TenantGuard)
export class BillingController {
  constructor(private billing: BillingService) {}
  private actor(req: any) { return req.user?.email ?? 'staff'; }

  @Post('invoices') createInvoice(@Req() req: any, @Body() body: unknown) {
    return this.billing.createInvoice(req.tenantId, createInvoiceDto.parse(body));
  }
  @Get('invoices') listInvoices(@Req() req: any, @Query('branchId') branchId?: string, @Query('status') status?: string) {
    return this.billing.listInvoices(req.tenantId, branchId, status);
  }
  @Get('invoices/:id') getInvoice(@Req() req: any, @Param('id') id: string) {
    return this.billing.getInvoice(req.tenantId, id);
  }
  @Post('invoices/:id/payments') recordPayments(@Req() req: any, @Param('id') id: string, @Body() body: unknown) {
    const parts = z.object({ payments: z.array(paymentPartDto).min(1) }).parse(body).payments;
    return this.billing.recordPayments(req.tenantId, id, parts, this.actor(req));
  }
  @Post('invoices/:id/payment-link') paymentLink(@Req() req: any, @Param('id') id: string) {
    return this.billing.paymentLink(req.tenantId, id);
  }
  @Post('payments/:id/refund') refund(@Req() req: any, @Param('id') id: string, @Body() body: unknown) {
    const d = refundDto.parse(body);
    return this.billing.refundPayment(req.tenantId, id, d.amountSar, d.reason, this.actor(req));
  }
  @Get('analytics/revenue-by-source') revenueBySource(@Req() req: any, @Query('branchId') branchId?: string) {
    return this.billing.revenueBySource(req.tenantId, branchId);
  }
}
