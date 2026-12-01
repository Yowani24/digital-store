import {
  BadGatewayException,
  BadRequestException,
  Injectable,
} from '@nestjs/common';
// import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { PrismaService } from '../prisma/prisma.service';
import { StripeService } from './stripe.service';
import type Stripe from 'stripe';
import { OrderStatus, PaymentStatus } from '../generated/prisma/enums';
import { releaseExpiredStockReservations } from '../order/stock-reservations';

@Injectable()
export class PaymentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stripe: StripeService,
  ) {}

  async createCheckout(orderId: string): Promise<{ url: string | null }> {
    await releaseExpiredStockReservations(this.prisma);
    const order = await this.prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { product: true },
    });

    if (order.status !== OrderStatus.PENDING) {
      throw new BadGatewayException('Order is not payable');
    }

    console.log('FRONTEND_URL =', process.env.FRONTEND_URL);
    const session = await this.stripe.createCheckoutSession(order);

    await this.prisma.$transaction(async (transaction) => {
      await transaction.payment.create({
        data: {
          orderId: order.id,
          gateway: 'stripe',
          gatewayPaymentId: session.id,
          method: 'card',
          amountCents: order.totalCents,
          expiresAt: session.expires_at
            ? new Date(session.expires_at * 1000)
            : null,
        },
      });

      if (order.stockReserved && session.expires_at) {
        await transaction.order.updateMany({
          where: {
            id: order.id,
            status: OrderStatus.PENDING,
            stockReserved: true,
          },
          data: {
            stockReservedUntil: new Date(session.expires_at * 1000),
          },
        });
      }
    });

    return { url: session.url };
  }

  async handleWebhook(rawBody: Buffer, signature: string): Promise<void> {
    let event: Stripe.Event;

    try {
      event = this.stripe.constructEvent(rawBody, signature);
    } catch (err) {
      console.error('Stripe signature error:', (err as Error).message);
      throw new BadRequestException('Invalid signature');
    }

    const target = this.toPaymentStatus(event);
    if (!target) return;

    const session = event.data.object as Stripe.Checkout.Session;
    const payment = await this.prisma.payment.findUnique({
      where: { gatewayPaymentId: session.id },
    });

    if (!payment || payment.status === PaymentStatus.APPROVED) return;

    try {
      await this.prisma.$transaction(async (trans) => {
        const order = await trans.order.findUnique({
          where: { id: payment.orderId },
          select: {
            id: true,
            productId: true,
            status: true,
            stockReserved: true,
          },
        });

        await trans.paymentEvent.create({
          data: {
            paymentId: payment.id,
            source: 'stripe_webhook',
            externalId: event.id,
            fromStatus: payment.status,
            toStatus: target,
          },
        });

        await trans.payment.update({
          where: { id: payment.id },
          data: { status: target },
        });

        if (target === PaymentStatus.APPROVED) {
          await trans.order.updateMany({
            where: { id: payment.orderId, status: OrderStatus.PENDING },
            data: {
              status: OrderStatus.PAID,
              stockReserved: false,
              stockReservedUntil: null,
            },
          });
        } else if (
          target === PaymentStatus.FAILED ||
          target === PaymentStatus.CANCELLED ||
          target === PaymentStatus.EXPIRED
        ) {
          const nextOrderStatus =
            target === PaymentStatus.EXPIRED
              ? OrderStatus.EXPIRED
              : OrderStatus.CANCELLED;
          const updated = await trans.order.updateMany({
            where: { id: payment.orderId, status: OrderStatus.PENDING },
            data: {
              status: nextOrderStatus,
              stockReserved: false,
              stockReservedUntil: null,
            },
          });

          if (updated.count === 1 && order?.stockReserved) {
            await trans.product.update({
              where: { id: order.productId },
              data: { stock: { increment: 1 } },
            });
          }
        }
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') return;
      throw error;
    }
  }

  private toPaymentStatus(event: Stripe.Event): PaymentStatus | null {
    switch (event.type) {
      case 'checkout.session.completed':
        return event.data.object.payment_status === 'paid'
          ? PaymentStatus.APPROVED
          : null;
      case 'checkout.session.async_payment_succeeded':
        return PaymentStatus.APPROVED;
      case 'checkout.session.async_payment_failed':
        return PaymentStatus.FAILED;
      case 'checkout.session.expired':
        return PaymentStatus.EXPIRED;
      default:
        return null;
    }
  }

  async findAll() {
    return this.prisma.payment.findMany();
  }

  findAllList(status?: PaymentStatus) {
    return this.prisma.payment.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        order: {
          select: {
            id: true,
            customerEmail: true,
            totalCents: true,
            status: true,
            product: {
              select: {
                name: true,
                priceCents: true,
              },
            },
          },
        },
      },
    });
  }

  findOne(id: number) {
    return `This action returns a #${id} payment`;
  }

  update(id: number, updatePaymentDto: UpdatePaymentDto) {
    return `This action updates a #${id} payment`;
  }

  remove(id: string) {
    return this.prisma.payment.delete({
      where: { id },
    });
  }
}
