import { ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

// tenant_id is resolved from the JWT server-side only; the client NEVER sends it.
// This guard FIRST runs the JWT strategy (populates req.user — audit fix:
// before this, nothing populated req.user, so every guarded endpoint 401'd),
// THEN resolves tenantId from the validated token.
@Injectable()
export class TenantGuard extends JwtAuthGuard {
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const ok = await super.canActivate(ctx);
    if (!ok) return false;
    const req = ctx.switchToHttp().getRequest();
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new UnauthorizedException('missing tenant');
    req.tenantId = tenantId;
    return true;
  }
}
