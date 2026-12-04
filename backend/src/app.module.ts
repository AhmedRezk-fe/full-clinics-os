import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ZodExceptionFilter } from './common/zod-exception.filter';
import { AuthModule } from './auth/auth.module';
import { TenantsModule } from './tenants/tenants.module';
import { PrismaModule } from './prisma/prisma.module';
import { BookingModule } from './booking/booking.module';
import { InboxModule } from './inbox/inbox.module';
import { BillingModule } from './billing/billing.module';
import { CampaignsModule } from './campaigns/campaigns.module';
import { RemindersModule } from './reminders/reminders.module';
import { AiModule } from './ai/ai.module';
// Slice 3 features follow the feature-based layout:
// backend/src/features/<feature>/ (module/controller/service/repository/dto).
import { WebsiteModule } from './features/website/website.module';
import { FinanceModule } from './features/finance/finance.module';
import { EmrModule } from './features/emr/emr.module';
import { QaModule } from './features/qa/qa.module';
import { InsuranceModule } from './features/insurance/insurance.module';
import { GoogleModule } from './features/google/google.module';

@Module({
  imports: [PrismaModule, AuthModule, TenantsModule, BookingModule, InboxModule, BillingModule, CampaignsModule, RemindersModule, AiModule, WebsiteModule, FinanceModule, EmrModule, QaModule, InsuranceModule, GoogleModule],
  providers: [{ provide: APP_FILTER, useClass: ZodExceptionFilter }],
})
export class AppModule {}
