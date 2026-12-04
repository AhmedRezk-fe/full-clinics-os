import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { TenantsModule } from './tenants/tenants.module';
import { PrismaModule } from './prisma/prisma.module';
import { BookingModule } from './booking/booking.module';
import { InboxModule } from './inbox/inbox.module';
import { BillingModule } from './billing/billing.module';
import { CampaignsModule } from './campaigns/campaigns.module';
import { RemindersModule } from './reminders/reminders.module';
import { AiModule } from './ai/ai.module';

@Module({ imports: [PrismaModule, AuthModule, TenantsModule, BookingModule, InboxModule, BillingModule, CampaignsModule, RemindersModule, AiModule] })
export class AppModule {}
