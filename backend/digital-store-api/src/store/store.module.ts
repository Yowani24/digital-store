import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import {
  AuthenticatedIdentityGuard,
  StoreAdminGuard,
} from '../security/request-identity';
import { StoreController } from './store.controller';
import { StoreDataCryptoService } from './store-data-crypto.service';
import { StoreService } from './store.service';

@Module({
  imports: [PrismaModule],
  controllers: [StoreController],
  providers: [
    StoreService,
    StoreDataCryptoService,
    AuthenticatedIdentityGuard,
    StoreAdminGuard,
  ],
  exports: [StoreService],
})
export class StoreModule {}
