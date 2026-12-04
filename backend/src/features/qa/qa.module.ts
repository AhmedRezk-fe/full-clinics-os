import { Module } from '@nestjs/common';
import { QaService } from './qa.service';
import { QaRepository } from './qa.repository';
import { QaController } from './qa.controller';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({ imports: [PrismaModule], controllers: [QaController], providers: [QaService, QaRepository], exports: [QaService] })
export class QaModule {}
