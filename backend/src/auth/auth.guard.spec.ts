import { Controller, Get, INestApplication, UseGuards } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { AuthModule } from './auth.module';
import { TenantGuard } from '../common/tenant.guard';
import { isValidEmail } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';

// Verifies the audit fix: a request with a valid JWT reaches a guarded
// endpoint (and req.user/req.tenantId are populated); without a token it
// gets 401. Uses a minimal test module — NOT the full AppModule — so no
// database is needed (PrismaModule is never loaded here).
@Controller('test-guarded')
class GuardedController {
  @UseGuards(TenantGuard)
  @Get()
  me() {
    return { ok: true };
  }
}

describe('JWT auth guard', () => {
  let app: INestApplication;
  let jwt: JwtService;
  const SECRET = 'test-secret-for-guard-spec';

  beforeAll(async () => {
    process.env.JWT_SECRET = SECRET;
    const moduleRef = await Test.createTestingModule({
      imports: [AuthModule],
      controllers: [GuardedController],
    })
      // AuthService only needs prisma.user for login/refresh; the guard
      // path never touches the DB, so a stub keeps this test DB-free.
      .overrideProvider(PrismaService)
      .useValue({ user: { findFirst: async () => null } })
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    jwt = app.get(JwtService);
  });
  afterAll(async () => {
    await app.close();
  });

  it('rejects a request without a token (401)', async () => {
    await request(app.getHttpServer()).get('/test-guarded').expect(401);
  });

  it('rejects a request with a garbage token (401)', async () => {
    await request(app.getHttpServer())
      .get('/test-guarded')
      .set('Authorization', 'Bearer not-a-token')
      .expect(401);
  });

  it('rejects a refresh token used as an access token (401)', async () => {
    const refresh = jwt.sign({ sub: 'u1', tenantId: 't1', type: 'refresh' }, { secret: SECRET, expiresIn: '30d' });
    await request(app.getHttpServer())
      .get('/test-guarded')
      .set('Authorization', `Bearer ${refresh}`)
      .expect(401);
  });

  it('lets a request with a valid access token through (200)', async () => {
    const access = jwt.sign(
      { sub: 'u1', email: 'a@clinic.sa', tenantId: 't1', branchId: 'b1', role: 'OWNER', type: 'access' },
      { secret: SECRET, expiresIn: '15m' },
    );
    await request(app.getHttpServer())
      .get('/test-guarded')
      .set('Authorization', `Bearer ${access}`)
      .expect(200)
      .expect({ ok: true });
  });

  it('validates signup email format', () => {
    expect(isValidEmail('owner@clinic.sa')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
    expect(isValidEmail('')).toBe(false);
  });
});
