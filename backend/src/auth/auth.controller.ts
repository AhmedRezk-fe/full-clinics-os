import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // Step 1 (email/password only): email only. Google/Apple skip this step
  // — the provider already returns a verified email — and go to Step 2.
  @Post('signup/step-1')
  signupStep1(@Body() body: { email: string }) {
    return this.auth.startEmailSignup(body.email);
  }

  @Post('health')
  health() {
    return { ok: true };
  }
}
