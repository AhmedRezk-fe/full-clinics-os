import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';

// tenant_id is resolved from the JWT server-side only; the client NEVER sends it.
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new UnauthorizedException('missing tenant');
    req.tenantId = tenantId;
    return true;
  }
}
