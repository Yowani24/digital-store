import { Module } from '@nestjs/common';
import { ProductService } from './product.service';
import { ProductController } from './product.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { ProductImageStorageService } from './product-image-storage.service';
import { AuthenticatedIdentityGuard } from '../security/request-identity';

@Module({
  imports: [PrismaModule],
  controllers: [ProductController],
  providers: [
    ProductService,
    ProductImageStorageService,
    AuthenticatedIdentityGuard,
  ],
})
export class ProductModule {}
