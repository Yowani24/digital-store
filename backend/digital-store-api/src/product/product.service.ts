import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { PrismaService } from '../prisma/prisma.service';
import { ProductType } from '../generated/prisma/enums';
import { releaseExpiredStockReservations } from '../order/stock-reservations';
import type { Prisma } from '../generated/prisma/client';
import {
  ProductImageStorageService,
  type ProductImageFile,
} from './product-image-storage.service';

@Injectable()
export class ProductService {
  private readonly logger = new Logger(ProductService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly imageStorage: ProductImageStorageService,
  ) {}

  async create(
    createProductDto: CreateProductDto,
    imageFiles: readonly ProductImageFile[] = [],
  ) {
    const productType = createProductDto.productType ?? ProductType.DIGITAL;
    const baseData = {
      name: createProductDto.name.trim(),
      description: createProductDto.description.trim(),
      priceCents: createProductDto.priceCents,
      active: createProductDto.active,
      productType,
    };

    let productData: Prisma.ProductCreateInput;
    if (productType === ProductType.DIGITAL) {
      const filePath = createProductDto.filePath?.trim();
      if (!filePath) {
        throw new BadRequestException('Digital products require a file path');
      }

      productData = {
        ...baseData,
        filePath,
        stock: null,
        shippingAvailable: false,
        pickupAvailable: false,
        shippingFeeCents: null,
        pickupInstructions: null,
      };
    } else {
      const stock = createProductDto.stock;
      const shippingAvailable = createProductDto.shippingAvailable === true;
      const pickupAvailable = createProductDto.pickupAvailable === true;
      const shippingFeeCents = createProductDto.shippingFeeCents;
      const pickupInstructions = createProductDto.pickupInstructions?.trim();

      if (
        typeof stock !== 'number' ||
        !Number.isInteger(stock) ||
        stock < 0
      ) {
        throw new BadRequestException('Physical products require valid stock');
      }
      if (!shippingAvailable && !pickupAvailable) {
        throw new BadRequestException(
          'Physical products require a delivery or pickup option',
        );
      }
      if (
        shippingAvailable &&
        (typeof shippingFeeCents !== 'number' ||
          !Number.isInteger(shippingFeeCents) ||
          shippingFeeCents < 0)
      ) {
        throw new BadRequestException(
          'Shipped products require a valid shipping fee',
        );
      }
      if (pickupAvailable && !pickupInstructions) {
        throw new BadRequestException(
          'Pickup products require pickup instructions',
        );
      }

      productData = {
        ...baseData,
        filePath: null,
        stock,
        shippingAvailable,
        pickupAvailable,
        shippingFeeCents: shippingAvailable ? shippingFeeCents : null,
        pickupInstructions: pickupAvailable ? pickupInstructions : null,
      };
    }

    const images = await this.imageStorage.uploadProductImages(imageFiles);
    try {
      return await this.prisma.product.create({
        data: { ...productData, images },
      });
    } catch (error) {
      if (images.length > 0) {
        try {
          await this.imageStorage.removeProductImages(images);
        } catch (cleanupError) {
          this.logger.error(
            'Failed to remove product images after product creation failed',
            cleanupError,
          );
        }
      }
      throw error;
    }
  }

  async findAll() {
    await releaseExpiredStockReservations(this.prisma);
    return this.prisma.product.findMany({
      include: {
        orders: {
          select: {
            id: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    await releaseExpiredStockReservations(this.prisma);
    return this.prisma.product.findUnique({
      where: { id },
    });
  }

  update(id: number, updateProductDto: UpdateProductDto) {
    return `This action updates a #${id} product`;
  }

  async remove(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      select: { images: true },
    });
    if (!product) throw new NotFoundException('Product not found');

    const deletedProduct = await this.prisma.product.delete({ where: { id } });

    try {
      await this.imageStorage.removeProductImages(product.images);
    } catch (error) {
      this.logger.error(
        `Product ${id} was deleted, but its images could not be removed`,
        error,
      );
    }

    return deletedProduct;
  }
}
