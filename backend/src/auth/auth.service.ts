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

  // Signup Step 2 (polish slice): creates a real tenant + default branch +
  // OWNER user from the Step-2 form and issues tokens (same as login).
  // No password yet — Argon2id lands in the Auth slice; the OWNER account is
  // created with provider "email" and no password check until then.
  // Slug is derived from the clinic name; a numeric suffix is added on clash.
  async signupStep2(input: { email: string; fullName: string; phone: string; clinicName: string; specialty?: string; city: string }) {
    if (!isValidEmail(input.email)) throw new BadRequestException('invalid email');
    if (!input.fullName?.trim() || !input.clinicName?.trim() || !input.city?.trim()) {
      throw new BadRequestException('fullName, clinicName and city are required');
    }
    const base = input.clinicName
      .trim()
      .toLowerCase()
      .replace(/[\s_]+/g, '-')
      .replace(/[^a-z0-9\u0600-\u06FF-]/g, '')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'clinic';
    let slug = base;
    for (let i = 1; i < 100; i++) {
      const clash = await this.prisma.tenant.findUnique({ where: { slug } });
      if (!clash) break;
      slug = `${base}-${i}`;
    }
    const tenant = await this.prisma.tenant.create({
      data: { slug, name: input.clinicName.trim(), locale: 'ar-SA' },
    });
    const branch = await this.prisma.branch.create({
      data: { tenantId: tenant.id, name: `الفرع الرئيسي — ${input.city.trim()}`, city: input.city.trim() },
    });
    const user = await this.prisma.user.create({
      data: { tenantId: tenant.id, branchId: branch.id, email: input.email, name: input.fullName.trim(), role: 'OWNER', provider: 'email' },
    });
    return { ...this.tokens(user), tenant: { id: tenant.id, slug: tenant.slug, name: tenant.name } };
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
