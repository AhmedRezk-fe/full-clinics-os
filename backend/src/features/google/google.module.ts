import { Module } from '@nestjs/common';
import { GoogleService } from './google.service';
import { GoogleRepository } from './google.repository';
import { GoogleController } from './google.controller';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({ imports: [PrismaModule], controllers: [GoogleController], providers: [GoogleService, GoogleRepository], exports: [GoogleService] })
export class GoogleModule {}
