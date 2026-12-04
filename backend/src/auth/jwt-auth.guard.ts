import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Applies the JWT strategy: no token / bad token / expired token → 401.
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
