import { Module } from '@nestjs/common';
import { TenantsController } from './tenants.controller';
import { TenantsService } from './tenants.service';
import { PrismaModule } from '../prisma/prisma.module';

// Scaffold only — tenant CRUD + per-tenant settings land in Slice 1.
@Module({ imports: [PrismaModule], controllers: [TenantsController], providers: [TenantsService] })
export class TenantsModule {}
