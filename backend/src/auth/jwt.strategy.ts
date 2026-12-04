import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

// Validates the access token and populates req.user. Without this strategy
// TenantGuard had nothing to read — every guarded endpoint returned 401
// (audit finding, Slice 1 full test). The JWT payload is the ONLY source of
// tenant/branch identity; the client never sends tenant_id.
export interface JwtPayload {
  sub: string; // user id
  email: string;
  tenantId: string;
  branchId?: string | null;
  role: string;
  type?: 'access' | 'refresh';
}

export interface AuthUser {
  userId: string;
  email: string;
  tenantId: string;
  branchId: string | null;
  role: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET ?? 'dev-only-secret-change-me',
    });
  }

  validate(payload: JwtPayload): AuthUser {
    if (!payload?.sub || !payload?.tenantId || payload.type === 'refresh') {
      throw new UnauthorizedException('invalid access token');
    }
    return {
      userId: payload.sub,
      email: payload.email,
      tenantId: payload.tenantId,
      branchId: payload.branchId ?? null,
      role: payload.role,
    };
  }
}
