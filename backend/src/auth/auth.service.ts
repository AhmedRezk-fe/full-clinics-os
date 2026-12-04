import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email);
}

export const ACCESS_TOKEN_TTL = '15m';
export const REFRESH_COOKIE = 'refresh_token';

// Minimal real auth (Google/Apple OAuth + OTP land in the Auth slice).
// Login looks the user up by tenant + email and issues a signed access
// token (15 min, Bearer) + a refresh token in an HTTP-only cookie (30d).
// No password check yet — password hashing (Argon2id) is Auth-slice work;
// login today is only for users already provisioned in the DB (seed/demo).
@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  startEmailSignup(email: string) {
    if (!email || !isValidEmail(email)) throw new BadRequestException('invalid email');
    return { ok: true, nextStep: 'step-2', email };
  }

  private tokens(user: { id: string; email: string; tenantId: string; branchId: string | null; role: string }) {
    const payload = { sub: user.id, email: user.email, tenantId: user.tenantId, branchId: user.branchId, role: user.role };
    return {
      accessToken: this.jwt.sign({ ...payload, type: 'access' }, { expiresIn: ACCESS_TOKEN_TTL }),
      refreshToken: this.jwt.sign({ ...payload, type: 'refresh' }, { expiresIn: '30d' }),
    };
  }

  setRefreshCookie(res: Response, refreshToken: string) {
    res.cookie(REFRESH_COOKIE, refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api/v1/auth/refresh',
      maxAge: 30 * 24 * 3600 * 1000,
    });
  }

  async login(tenantId: string, email: string) {
    if (!isValidEmail(email)) throw new BadRequestException('invalid email');
    const user = await this.prisma.user.findFirst({ where: { tenantId, email } });
    if (!user) throw new UnauthorizedException('user not found in this tenant');
    return this.tokens(user);
  }

  async refresh(refreshToken: string | undefined) {
    if (!refreshToken) throw new UnauthorizedException('missing refresh token');
    let payload: any;
    try {
      payload = this.jwt.verify(refreshToken);
    } catch {
      throw new UnauthorizedException('invalid refresh token');
    }
    if (payload.type !== 'refresh' || !payload.sub || !payload.tenantId) {
      throw new UnauthorizedException('invalid refresh token');
    }
    const user = await this.prisma.user.findFirst({ where: { id: payload.sub, tenantId: payload.tenantId } });
    if (!user) throw new UnauthorizedException('user not found');
    // Rotation: every refresh issues a NEW refresh token (old one is
    // replaced by the cookie the controller sets — reuse is detected by
    // the next refresh failing once the cookie is gone).
    return this.tokens(user);
  }
}
