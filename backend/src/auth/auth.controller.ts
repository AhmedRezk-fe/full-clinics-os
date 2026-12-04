import { Body, Controller, Post, Req, Res } from '@nestjs/common';
import { z } from 'zod';
import { Response } from 'express';
import { AuthService, REFRESH_COOKIE } from './auth.service';

const loginDto = z.object({ tenantId: z.string().min(1), email: z.string().email() });

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // Step 1 (email/password only): email only. Google/Apple skip this step
  // — the provider already returns a verified email — and go to Step 2.
  @Post('signup/step-1')
  signupStep1(@Body() body: { email: string }) {
    return this.auth.startEmailSignup(body.email);
  }

  // Login: issues a signed access token (15 min) + refresh token in an
  // HTTP-only cookie. No password check yet (Auth slice adds Argon2id);
  // the user must already exist in the tenant (seed/demo provisioning).
  @Post('login')
  async login(@Body() body: unknown, @Res({ passthrough: true }) res: Response) {
    const d = loginDto.parse(body);
    const { accessToken, refreshToken } = await this.auth.login(d.tenantId, d.email);
    this.auth.setRefreshCookie(res, refreshToken);
    return { accessToken };
  }

  @Post('refresh')
  async refresh(@Req() req: any, @Res({ passthrough: true }) res: Response) {
    const { accessToken, refreshToken } = await this.auth.refresh(req.cookies?.[REFRESH_COOKIE]);
    this.auth.setRefreshCookie(res, refreshToken);
    return { accessToken };
  }

  @Post('logout')
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(REFRESH_COOKIE, { path: '/api/v1/auth/refresh' });
    return { ok: true };
  }

  @Post('health')
  health() {
    return { ok: true };
  }
}
