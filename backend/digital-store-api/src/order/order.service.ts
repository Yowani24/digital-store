import { BadRequestException, Injectable } from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OrderService {
  constructor(private readonly prisma: PrismaService) {}
  async create(dto: CreateOrderDto) {
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
    });

    if (!product || !product.active) {
      throw new BadRequestException('Product not available');
    }
    return this.prisma.order.create({
      data: { ...dto, totalCents: product.priceCents },
    });
  }

  findAll() {
    return this.prisma.order.findMany({
      include: {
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
    return this.prisma.order.delete({
      where: { id },
    });
  }
}
