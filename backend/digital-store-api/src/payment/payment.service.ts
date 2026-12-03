import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
// import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { PrismaService } from '../prisma/prisma.service';
import { StripeService } from './stripe.service';
import type Stripe from 'stripe';
import { OrderStatus, PaymentStatus } from '../generated/prisma/enums';
import { releaseExpiredStockReservations } from '../order/stock-reservations';

export type CheckoutResult =
  | { url: string; status: 'ready' }
  | { url: null; status: 'processing' };

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stripe: StripeService,
  ) {}

  async createCheckout(
    orderId: string,
    userId: string,
  ): Promise<CheckoutResult> {
    await releaseExpiredStockReservations(this.prisma);
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      include: { product: true },
    });
    if (!order) throw new NotFoundException('Order not found');

    if (order.status !== OrderStatus.PENDING) {
      throw new ConflictException('Order is not payable');
    }

    const approvedPayment = await this.prisma.payment.findFirst({
      where: {
        orderId: order.id,
        gateway: 'stripe',
        status: PaymentStatus.APPROVED,
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });
    if (approvedPayment) {
      return { url: null, status: 'processing' };
    }

    const reusablePayment = await this.prisma.payment.findFirst({
      where: {
        orderId: order.id,
        gateway: 'stripe',
        status: { in: [PaymentStatus.PENDING, PaymentStatus.FAILED] },
        gatewayPaymentId: { not: null },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (reusablePayment?.gatewayPaymentId) {
      const session = await this.stripe.retrieveCheckoutSession(
        reusablePayment.gatewayPaymentId,
      );
      if (session.payment_status === 'paid') {
        return { url: null, status: 'processing' };
      }
      if (session.status === 'open' && session.url) {
        return { url: session.url, status: 'ready' };
      }
      if (session.status === 'complete') {
        return { url: null, status: 'processing' };
      }
    }

    const session = await this.stripe.createCheckoutSession(order);
    if (!session.url) {
      throw new BadGatewayException('Stripe did not return a checkout URL');
    }

    try {
      await this.prisma.$transaction(async (transaction) => {
        const stillPending = await transaction.order.updateMany({
          where: {
            id: order.id,
            userId,
            status: OrderStatus.PENDING,
          },
          data: {
            status: OrderStatus.PENDING,
            ...(order.stockReserved && session.expires_at
              ? { stockReservedUntil: new Date(session.expires_at * 1000) }
              : {}),
          },
        });
        if (stillPending.count !== 1) {
          throw new ConflictException(
            'Order status changed before checkout could be started',
          );
        }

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
      });
    } catch (error) {
      try {
        await this.stripe.expireCheckoutSession(session.id);
      } catch (expireError) {
        this.logger.error(
          `Unable to expire unrecorded Stripe session ${session.id}: ${String(expireError)}`,
        );
      }
      throw error;
    }

    return { url: session.url, status: 'ready' };
  }

  async cancelOrder(orderId: string, userId: string) {
    await releaseExpiredStockReservations(this.prisma);
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      select: {
        id: true,
        productId: true,
        status: true,
        stockReserved: true,
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.status === OrderStatus.CANCELLED) {
      return { id: order.id, status: order.status };
    }
    if (order.status !== OrderStatus.PENDING) {
      throw new ConflictException('Only unpaid orders can be cancelled');
    }

    return this.prisma.$transaction(async (transaction) => {
      const lockedOrder = await transaction.order.updateMany({
        where: { id: order.id, userId, status: OrderStatus.PENDING },
        data: { status: OrderStatus.PENDING },
      });
      if (lockedOrder.count === 0) {
        const currentOrder = await transaction.order.findUnique({
          where: { id: order.id },
          select: { status: true },
        });
        if (
          currentOrder?.status === OrderStatus.CANCELLED ||
          currentOrder?.status === OrderStatus.EXPIRED
        ) {
          return { id: order.id, status: currentOrder.status };
        }
        throw new ConflictException(
          'Order status changed before it could be cancelled',
        );
      }

      const checkoutPayments = await transaction.payment.findMany({
        where: {
          orderId,
          gateway: 'stripe',
          gatewayPaymentId: { not: null },
          status: { in: [PaymentStatus.PENDING, PaymentStatus.FAILED] },
        },
        select: { gatewayPaymentId: true },
      });
      for (const payment of checkoutPayments) {
        if (!payment.gatewayPaymentId) continue;

        let session = await this.stripe.retrieveCheckoutSession(
          payment.gatewayPaymentId,
        );
        if (session.status === 'open') {
          try {
            session = await this.stripe.expireCheckoutSession(session.id);
          } catch (error) {
            const latestSession = await this.stripe.retrieveCheckoutSession(
              session.id,
            );
            if (latestSession.status === 'open') throw error;
            session = latestSession;
          }
        }

        if (session.status === 'complete') {
          throw new ConflictException(
            'Payment is already processing; wait for Stripe to confirm its status',
          );
        }
      }

      const cancelled = await transaction.order.updateMany({
        where: { id: order.id, userId, status: OrderStatus.PENDING },
        data: {
          status: OrderStatus.CANCELLED,
          stockReserved: false,
          stockReservedUntil: null,
        },
      });

      if (cancelled.count === 0) {
        const currentOrder = await transaction.order.findUnique({
          where: { id: order.id },
          select: { status: true },
        });
        if (
          currentOrder?.status === OrderStatus.CANCELLED ||
          currentOrder?.status === OrderStatus.EXPIRED
        ) {
          return { id: order.id, status: currentOrder.status };
        }
        throw new ConflictException(
          'Order status changed before it could be cancelled',
        );
      }

      if (order.stockReserved) {
        await transaction.product.update({
          where: { id: order.productId },
          data: { stock: { increment: 1 } },
        });
      }

      return { id: order.id, status: OrderStatus.CANCELLED };
    });
  }

  async handleWebhook(rawBody: Buffer, signature: string): Promise<void> {
    let event: Stripe.Event;

    try {
      event = this.stripe.constructEvent(rawBody, signature);
    } catch (err) {
      this.logger.warn(`Stripe signature verification failed: ${String(err)}`);
      throw new BadRequestException('Invalid signature');
    }

    const target = this.toPaymentStatus(event);
    if (!target) return;

    const payment = await this.findPaymentForEvent(event);
    if (!payment) {
      this.logger.error(
        `No Stripe payment record found for event ${event.id} (${event.type}); Stripe will retry`,
      );
      throw new ServiceUnavailableException(
        'Stripe payment record is not available yet',
      );
    }

    if (target === PaymentStatus.APPROVED) {
      await this.confirmPayment(payment.id, 'stripe_webhook', event.id);
      return;
    }

    const terminalEvent =
      event.type === 'checkout.session.expired' ||
      event.type === 'checkout.session.async_payment_failed';
    await this.recordPaymentFailure(
      payment.id,
      target,
      event.id,
      terminalEvent,
    );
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
      case 'payment_intent.succeeded':
        return PaymentStatus.APPROVED;
      case 'payment_intent.payment_failed':
        return PaymentStatus.FAILED;
      default:
        return null;
    }
  }

  private async findPaymentForEvent(event: Stripe.Event) {
    if (event.type.startsWith('checkout.session.')) {
      const session = event.data.object as Stripe.Checkout.Session;
      const payment = await this.prisma.payment.findUnique({
        where: { gatewayPaymentId: session.id },
      });
      if (payment) return payment;

      const orderId = session.metadata?.orderId ?? session.client_reference_id;
      if (!orderId) return null;
      return this.prisma.payment.findFirst({
        where: { orderId, gateway: 'stripe' },
        orderBy: { createdAt: 'desc' },
      });
    }

    if (event.type.startsWith('payment_intent.')) {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      const orderId = paymentIntent.metadata.orderId;
      if (!orderId) return null;
      return this.prisma.payment.findFirst({
        where: { orderId, gateway: 'stripe' },
        orderBy: { createdAt: 'desc' },
      });
    }

    return null;
  }

  private async confirmPayment(
    paymentId: string,
    source: string,
    externalId: string,
  ) {
    try {
      await this.prisma.$transaction(async (transaction) => {
        const payment = await transaction.payment.findUnique({
          where: { id: paymentId },
        });
        if (!payment) {
          throw new ServiceUnavailableException(
            'Stripe payment record is not available yet',
          );
        }

        await transaction.paymentEvent.create({
          data: {
            paymentId,
            source,
            externalId,
            fromStatus: payment.status,
            toStatus: PaymentStatus.APPROVED,
          },
        });
        if (payment.status !== PaymentStatus.APPROVED) {
          await transaction.payment.update({
            where: { id: paymentId },
            data: { status: PaymentStatus.APPROVED },
          });
        }

        const updatedOrder = await transaction.order.updateMany({
          where: { id: payment.orderId, status: OrderStatus.PENDING },
          data: {
            status: OrderStatus.PAID,
            stockReserved: false,
            stockReservedUntil: null,
          },
        });
        if (updatedOrder.count === 0) {
          const currentOrder = await transaction.order.findUnique({
            where: { id: payment.orderId },
            select: { status: true },
          });
          if (currentOrder?.status !== OrderStatus.PAID) {
            this.logger.error(
              `Stripe confirmed payment ${paymentId}, but order ${payment.orderId} is not pending`,
            );
          }
        }
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') return;
      throw error;
    }
  }

  private async recordPaymentFailure(
    paymentId: string,
    target: PaymentStatus,
    externalId: string,
    terminalEvent: boolean,
  ) {
    try {
      await this.prisma.$transaction(async (transaction) => {
        const payment = await transaction.payment.findUnique({
          where: { id: paymentId },
        });
        if (!payment) {
          throw new ServiceUnavailableException(
            'Stripe payment record is not available yet',
          );
        }
        const order = await transaction.order.findUnique({
          where: { id: payment.orderId },
          select: {
            id: true,
            productId: true,
            status: true,
            stockReserved: true,
          },
        });
        await transaction.paymentEvent.create({
          data: {
            paymentId,
            source: 'stripe_webhook',
            externalId,
            fromStatus: payment.status,
            toStatus: target,
          },
        });

        if (payment.status === PaymentStatus.APPROVED) return;
        await transaction.payment.update({
          where: { id: paymentId },
          data: { status: target },
        });
        if (!terminalEvent || order?.status !== OrderStatus.PENDING) return;

        const activeAttempt = await transaction.payment.findFirst({
          where: {
            orderId: payment.orderId,
            id: { not: paymentId },
            gateway: 'stripe',
            status: { in: [PaymentStatus.PENDING, PaymentStatus.FAILED] },
            expiresAt: { gt: new Date() },
          },
          select: { id: true },
        });
        if (activeAttempt) return;

        const nextOrderStatus =
          target === PaymentStatus.EXPIRED
            ? OrderStatus.EXPIRED
            : OrderStatus.CANCELLED;
        const updated = await transaction.order.updateMany({
          where: { id: payment.orderId, status: OrderStatus.PENDING },
          data: {
            status: nextOrderStatus,
            stockReserved: false,
            stockReservedUntil: null,
          },
        });

        if (updated.count === 1 && order.stockReserved) {
          await transaction.product.update({
            where: { id: order.productId },
            data: { stock: { increment: 1 } },
          });
        }
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') return;
      throw error;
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
