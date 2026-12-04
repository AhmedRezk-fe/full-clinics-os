import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

// Scaffold only — full auth (Google/Apple/email, Step 1/Step 2, OTP,
// HTTP-only refresh cookie) lands in the Auth slice PR.
@Module({
  imports: [JwtModule.register({})],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
