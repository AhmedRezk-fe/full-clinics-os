import { Module } from '@nestjs/common';
import { TenantsController } from './tenants.controller';

// Scaffold only — tenant CRUD + per-tenant settings land in Slice 1.
@Module({ controllers: [TenantsController] })
export class TenantsModule {}
