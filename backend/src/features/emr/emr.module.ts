import { Module } from '@nestjs/common';
import { EmrService } from './emr.service';
import { EmrRepository } from './emr.repository';
import { EmrController } from './emr.controller';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({ imports: [PrismaModule], controllers: [EmrController], providers: [EmrService, EmrRepository], exports: [EmrService] })
export class EmrModule {}
