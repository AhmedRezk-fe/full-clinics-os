import { Module } from '@nestjs/common';
import { InsuranceService } from './insurance.service';
import { InsuranceRepository } from './insurance.repository';
import { InsuranceController } from './insurance.controller';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({ imports: [PrismaModule], controllers: [InsuranceController], providers: [InsuranceService, InsuranceRepository], exports: [InsuranceService] })
export class InsuranceModule {}
