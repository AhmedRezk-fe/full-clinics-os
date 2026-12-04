import { Module } from '@nestjs/common';
import { WebsiteService } from './website.service';
import { WebsiteRepository } from './website.repository';
import { PublicWebsiteController, WebsiteController } from './website.controller';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({ imports: [PrismaModule], controllers: [PublicWebsiteController, WebsiteController], providers: [WebsiteService, WebsiteRepository], exports: [WebsiteService] })
export class WebsiteModule {}
