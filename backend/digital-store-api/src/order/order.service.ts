import { BadRequestException, Injectable } from '@nestjs/common';
import { FulfillmentMethod, ProductType } from '../generated/prisma/enums';
import type { Prisma } from '../generated/prisma/client';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { PrismaService } from '../prisma/prisma.service';
import {
  releaseExpiredStockReservations,
  STOCK_RESERVATION_DURATION_MS,
} from './stock-reservations';

@Injectable()
export class OrderService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateOrderDto) {
    await releaseExpiredStockReservations(this.prisma);

    return this.prisma.$transaction(async (transaction) => {
      const product = await transaction.product.findUnique({
        where: { id: dto.productId },
      });

      if (!product || !product.active) {
        throw new BadRequestException('Product not available');
      }

      let fulfillmentMethod: FulfillmentMethod;
      let shippingFeeCents = 0;
      let shippingAddress: Prisma.InputJsonObject | undefined;
      const isPhysical = product.productType === ProductType.PHYSICAL;

      if (isPhysical) {
        const requestedFulfillment = dto.fulfillmentMethod;
        if (
          !requestedFulfillment ||
          requestedFulfillment === FulfillmentMethod.DIGITAL
        ) {
          throw new BadRequestException('Choose a delivery method');
        }

        fulfillmentMethod = requestedFulfillment;

        if (fulfillmentMethod === FulfillmentMethod.SHIPPING) {
          if (!product.shippingAvailable || !dto.shippingAddress) {
            throw new BadRequestException(
              'Shipping details are required for this product',
            );
          }
          if (product.shippingFeeCents === null) {
            throw new BadRequestException('Shipping fee is not configured');
          }

          shippingFeeCents = product.shippingFeeCents;
          shippingAddress = {
            postalCode: dto.shippingAddress.postalCode,
            street: dto.shippingAddress.street,
            number: dto.shippingAddress.number,
            complement: dto.shippingAddress.complement ?? '',
            neighborhood: dto.shippingAddress.neighborhood,
            city: dto.shippingAddress.city,
            state: dto.shippingAddress.state,
          };
        } else if (!product.pickupAvailable) {
          throw new BadRequestException(
            'Pickup is not available for this product',
          );
        }

        if (product.stock === null || product.stock < 1) {
          throw new BadRequestException('Product is out of stock');
        }
      } else {
        if (
          dto.fulfillmentMethod &&
          dto.fulfillmentMethod !== FulfillmentMethod.DIGITAL
        ) {
          throw new BadRequestException(
            'Digital products are delivered digitally',
          );
        }
        fulfillmentMethod = FulfillmentMethod.DIGITAL;
      }

      const totalCents = product.priceCents + shippingFeeCents;
      if (!Number.isSafeInteger(totalCents) || totalCents > 2_147_483_647) {
        throw new BadRequestException('Order total is too high');
      }

      if (isPhysical) {
        const stockUpdate = await transaction.product.updateMany({
          where: {
            id: product.id,
            active: true,
            productType: ProductType.PHYSICAL,
            stock: { gt: 0 },
          },
          data: { stock: { decrement: 1 } },
        });

        if (stockUpdate.count !== 1) {
          throw new BadRequestException('Product is out of stock');
        }
      }

      return transaction.order.create({
        data: {
          productId: product.id,
          customerName: dto.customerName.trim(),
          customerEmail: dto.customerEmail.trim(),
          fulfillmentMethod,
          ...(shippingAddress ? { shippingAddress } : {}),
          totalCents,
          stockReserved: isPhysical,
          stockReservedUntil: isPhysical
            ? new Date(Date.now() + STOCK_RESERVATION_DURATION_MS)
            : null,
        },
      });
    });
  }

  findAll() {
    return this.prisma.order.findMany({
      select: {
        id: true,
        productId: true,
        customerName: true,
        customerEmail: true,
        fulfillmentMethod: true,
        totalCents: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        product: true,
        payments: {
          select: {
            status: true,
          },
        },
      },
    });
  }

  findOne(id: number) {
    return `This action returns a #${id} order`;
  }

  update(id: number, updateOrderDto: UpdateOrderDto) {
    return `This action updates a #${id} order`;
  }

  remove(id: string) {
    return this.prisma.$transaction(async (transaction) => {
      const order = await transaction.order.findUnique({
        where: { id },
        select: { productId: true, stockReserved: true },
      });

      if (!order) throw new BadRequestException('Order not found');

      if (order.stockReserved) {
        await transaction.product.update({
          where: { id: order.productId },
          data: { stock: { increment: 1 } },
        });
      }

      return transaction.order.delete({ where: { id } });
    });
  }
}
