import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { StoreDataCryptoService } from '../store/store-data-crypto.service';
import { UserController } from './user.controller';
import { UserService } from './user.service';

@Module({
  imports: [PrismaModule],
  controllers: [UserController],
  providers: [UserService, StoreDataCryptoService],
  exports: [UserService],
})
export class UserModule {}
