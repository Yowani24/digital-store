import { BadRequestException, Injectable } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { PrismaService } from '../prisma/prisma.service';
import { ProductType } from '../generated/prisma/enums';
import { releaseExpiredStockReservations } from '../order/stock-reservations';

@Injectable()
export class ProductService {
  constructor(private readonly prisma: PrismaService) {}

  create(createProductDto: CreateProductDto) {
    const productType = createProductDto.productType ?? ProductType.DIGITAL;
    const baseData = {
      name: createProductDto.name.trim(),
      description: createProductDto.description.trim(),
      priceCents: createProductDto.priceCents,
      active: createProductDto.active,
      productType,
    };

    if (productType === ProductType.DIGITAL) {
      const filePath = createProductDto.filePath?.trim();
      if (!filePath) {
        throw new BadRequestException('Digital products require a file path');
      }

      return this.prisma.product.create({
        data: {
          ...baseData,
          filePath,
          stock: null,
          shippingAvailable: false,
          pickupAvailable: false,
          shippingFeeCents: null,
          pickupInstructions: null,
        },
      });
    }

    const stock = createProductDto.stock;
    const shippingAvailable = createProductDto.shippingAvailable === true;
    const pickupAvailable = createProductDto.pickupAvailable === true;
    const shippingFeeCents = createProductDto.shippingFeeCents;
    const pickupInstructions = createProductDto.pickupInstructions?.trim();

    if (typeof stock !== 'number' || !Number.isInteger(stock) || stock < 0) {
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

    return this.prisma.product.create({
      data: {
        ...baseData,
        filePath: null,
        stock,
        shippingAvailable,
        pickupAvailable,
        shippingFeeCents: shippingAvailable ? shippingFeeCents : null,
        pickupInstructions: pickupAvailable ? pickupInstructions : null,
      },
    });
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

  remove(id: string) {
    return this.prisma.product.delete({
      where: { id },
    });
  }
}
