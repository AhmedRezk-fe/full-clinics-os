import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { TenantsModule } from './tenants/tenants.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({ imports: [PrismaModule, AuthModule, TenantsModule] })
export class AppModule {}
