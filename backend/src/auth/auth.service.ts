import { Injectable } from '@nestjs/common';

@Injectable()
export class AuthService {
  startEmailSignup(email: string) {
    // TODO (Auth slice): validate email, send OTP, create pending signup.
    return { ok: true, nextStep: 'step-2', email };
  }
}
