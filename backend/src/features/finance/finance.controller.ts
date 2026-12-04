import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { FinanceService } from './finance.service';
import { commissionDto, expenseDto, manualIncomeDto, setEnabledDto } from './dto/finance.dto';
import { TenantGuard } from '../../common/tenant.guard';

// Finance add-on — HTTP only: parse + delegate, no business logic here.
// Every route except status() 404s when the tenant has not enabled the
// add-on (FinanceService.requireEnabled). TenantGuard on all routes.
@Controller('finance')
@UseGuards(TenantGuard)
export class FinanceController {
  constructor(private finance: FinanceService) {}
  private actor(req: any) { return req.user?.email ?? 'staff'; }
  private auth(req: any) { return { userId: req.user?.userId ?? '', email: req.user?.email ?? '', role: req.user?.role ?? 'VIEWER' }; }

  @Get('status') status(@Req() req: any) {
    return this.finance.status(req.tenantId);
  }
  @Patch('enabled') setEnabled(@Req() req: any, @Body() body: unknown) {
    return this.finance.setEnabled(req.tenantId, setEnabledDto.parse(body).enabled, req.user?.role ?? 'VIEWER');
  }
  @Get('income') income(@Req() req: any, @Query('branchId') branchId?: string, @Query('from') from?: string, @Query('to') to?: string) {
    return this.finance.listIncome(req.tenantId, branchId, from, to);
  }
  @Post('income') addIncome(@Req() req: any, @Body() body: unknown) {
    return this.finance.addManualIncome(req.tenantId, manualIncomeDto.parse(body), this.actor(req));
  }
  @Get('expenses') expenses(@Req() req: any, @Query('branchId') branchId?: string, @Query('from') from?: string, @Query('to') to?: string, @Query('category') category?: string) {
    return this.finance.listExpenses(req.tenantId, branchId, from, to, category);
  }
  @Post('expenses') addExpense(@Req() req: any, @Body() body: unknown) {
    return this.finance.addExpense(req.tenantId, expenseDto.parse(body), this.actor(req));
  }
  @Get('commissions') commissions(@Req() req: any, @Query('branchId') branchId?: string) {
    return this.finance.listCommissions(req.tenantId, this.auth(req), branchId);
  }
  @Post('commissions') recordCommission(@Req() req: any, @Body() body: unknown) {
    return this.finance.recordCommission(req.tenantId, commissionDto.parse(body));
  }
  @Post('commissions/:id/pay') payCommission(@Req() req: any, @Param('id') id: string) {
    return this.finance.markCommissionPaid(req.tenantId, id);
  }
  @Get('report') report(@Req() req: any, @Query('from') from?: string, @Query('to') to?: string, @Query('branchId') branchId?: string) {
    return this.finance.profitReport(req.tenantId, from, to, branchId);
  }
}
