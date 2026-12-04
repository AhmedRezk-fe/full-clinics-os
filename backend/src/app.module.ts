import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { TenantsModule } from './tenants/tenants.module';
import { PrismaModule } from './prisma/prisma.module';
import { BookingModule } from './booking/booking.module';
import { InboxModule } from './inbox/inbox.module';

@Module({ imports: [PrismaModule, AuthModule, TenantsModule, BookingModule, InboxModule] })
export class AppModule {}
