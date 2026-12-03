import { Test, TestingModule } from '@nestjs/testing';
import { OrderStatus, PaymentStatus } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { PaymentService } from './payment.service';
import { StripeService } from './stripe.service';
import type Stripe from 'stripe';

function createFixture() {
  const payment = {
    id: 'payment-1',
    orderId: 'order-1',
    gateway: 'stripe',
    gatewayPaymentId: 'cs_test_1',
    status: PaymentStatus.PENDING,
    amountCents: 1599,
    expiresAt: new Date(Date.now() + 60_000),
  };
  const order = {
    id: 'order-1',
    userId: 'user-1',
    productId: 'product-1',
    status: OrderStatus.PENDING,
    stockReserved: true,
    stockReservedUntil: new Date(Date.now() + 60_000),
    totalCents: 1599,
    customerEmail: 'buyer@example.com',
    fulfillmentMethod: 'DIGITAL',
    product: {
      id: 'product-1',
      name: 'Sample product',
      priceCents: 1599,
      shippingFeeCents: null,
    },
  };
  const transaction = {
    payment: {
      findUnique: jest.fn().mockResolvedValue(payment),
      findFirst: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockResolvedValue(payment),
      update: jest.fn().mockResolvedValue(payment),
    },
    paymentEvent: {
      create: jest.fn().mockResolvedValue({ id: 'event-1' }),
    },
    order: {
      findUnique: jest.fn().mockResolvedValue(order),
      findFirst: jest.fn().mockResolvedValue(order),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    product: {
      update: jest.fn().mockResolvedValue({ id: 'product-1' }),
    },
  };
  const prisma = {
    payment: {
      findUnique: jest.fn().mockResolvedValue(payment),
      findFirst: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
    },
    order: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue(order),
    },
    $transaction: jest.fn(
      (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    ),
  };
  const stripe = {
    constructEvent: jest.fn(),
    createCheckoutSession: jest.fn(),
    retrieveCheckoutSession: jest.fn(),
    expireCheckoutSession: jest.fn(),
  };

  return { order, payment, prisma, stripe, transaction };
}

describe('PaymentService', () => {
  let service: PaymentService;
  let fixture: ReturnType<typeof createFixture>;

  beforeEach(async () => {
    fixture = createFixture();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentService,
        { provide: PrismaService, useValue: fixture.prisma },
        { provide: StripeService, useValue: fixture.stripe },
      ],
    }).compile();

    service = module.get<PaymentService>(PaymentService);
  });

  it('marks the order paid when a completed checkout session is paid', async () => {
    fixture.stripe.constructEvent.mockReturnValue({
      id: 'evt_checkout_paid',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_1',
          payment_status: 'paid',
          metadata: { orderId: 'order-1' },
        },
      },
    } as Stripe.Event);

    await service.handleWebhook(Buffer.from('payload'), 'signature');

    expect(fixture.transaction.payment.update).toHaveBeenCalledWith({
      where: { id: 'payment-1' },
      data: { status: PaymentStatus.APPROVED },
    });
    expect(fixture.transaction.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'order-1', status: OrderStatus.PENDING },
      data: {
        status: OrderStatus.PAID,
        stockReserved: false,
        stockReservedUntil: null,
      },
    });
  });

  it('reconciles successful PaymentIntent events using order metadata', async () => {
    fixture.prisma.payment.findFirst.mockResolvedValue(fixture.payment);
    fixture.stripe.constructEvent.mockReturnValue({
      id: 'evt_intent_paid',
      type: 'payment_intent.succeeded',
      data: {
        object: {
          id: 'pi_test_1',
          metadata: { orderId: 'order-1' },
        },
      },
    } as Stripe.Event);

    await service.handleWebhook(Buffer.from('payload'), 'signature');

    expect(fixture.prisma.payment.findFirst).toHaveBeenCalledWith({
      where: { orderId: 'order-1', gateway: 'stripe' },
      orderBy: { createdAt: 'desc' },
    });
    expect(fixture.transaction.order.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: OrderStatus.PAID }),
      }),
    );
  });

  it('keeps an order payable after a card attempt fails inside checkout', async () => {
    fixture.prisma.payment.findFirst.mockResolvedValue(fixture.payment);
    fixture.stripe.constructEvent.mockReturnValue({
      id: 'evt_intent_failed',
      type: 'payment_intent.payment_failed',
      data: {
        object: {
          id: 'pi_test_1',
          metadata: { orderId: 'order-1' },
        },
      },
    } as Stripe.Event);

    await service.handleWebhook(Buffer.from('payload'), 'signature');

    expect(fixture.transaction.payment.update).toHaveBeenCalledWith({
      where: { id: 'payment-1' },
      data: { status: PaymentStatus.FAILED },
    });
    expect(fixture.transaction.order.updateMany).not.toHaveBeenCalled();
    expect(fixture.transaction.product.update).not.toHaveBeenCalled();
  });

  it('releases reserved stock when a checkout session expires', async () => {
    fixture.stripe.constructEvent.mockReturnValue({
      id: 'evt_checkout_expired',
      type: 'checkout.session.expired',
      data: {
        object: {
          id: 'cs_test_1',
          metadata: { orderId: 'order-1' },
        },
      },
    } as Stripe.Event);

    await service.handleWebhook(Buffer.from('payload'), 'signature');

    expect(fixture.transaction.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'order-1', status: OrderStatus.PENDING },
      data: {
        status: OrderStatus.EXPIRED,
        stockReserved: false,
        stockReservedUntil: null,
      },
    });
    expect(fixture.transaction.product.update).toHaveBeenCalledWith({
      where: { id: 'product-1' },
      data: { stock: { increment: 1 } },
    });
  });

  it('reuses an open checkout session for a pending order', async () => {
    fixture.prisma.payment.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(fixture.payment);
    fixture.stripe.retrieveCheckoutSession.mockResolvedValue({
      id: 'cs_test_1',
      status: 'open',
      payment_status: 'unpaid',
      url: 'https://checkout.stripe.com/c/pay/cs_test_1',
    });

    await expect(service.createCheckout('order-1', 'user-1')).resolves.toEqual({
      url: 'https://checkout.stripe.com/c/pay/cs_test_1',
      status: 'ready',
    });
    expect(fixture.stripe.createCheckoutSession).not.toHaveBeenCalled();
  });

  it('does not mark an order paid from a checkout request before the webhook', async () => {
    fixture.prisma.payment.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(fixture.payment);
    fixture.stripe.retrieveCheckoutSession.mockResolvedValue({
      id: 'cs_test_1',
      status: 'complete',
      payment_status: 'paid',
      url: null,
    });

    await expect(service.createCheckout('order-1', 'user-1')).resolves.toEqual({
      url: null,
      status: 'processing',
    });
    expect(fixture.transaction.order.updateMany).not.toHaveBeenCalled();
  });

  it('expires a newly opened Stripe session if the order was cancelled concurrently', async () => {
    fixture.prisma.payment.findFirst.mockResolvedValue(null);
    fixture.stripe.createCheckoutSession.mockResolvedValue({
      id: 'cs_test_new',
      status: 'open',
      payment_status: 'unpaid',
      url: 'https://checkout.stripe.com/c/pay/cs_test_new',
      expires_at: Math.floor(Date.now() / 1000) + 1800,
    });
    fixture.transaction.order.updateMany.mockResolvedValueOnce({ count: 0 });

    await expect(
      service.createCheckout('order-1', 'user-1'),
    ).rejects.toThrow('Order status changed before checkout could be started');
    expect(fixture.stripe.expireCheckoutSession).toHaveBeenCalledWith(
      'cs_test_new',
    );
    expect(fixture.transaction.payment.create).not.toHaveBeenCalled();
  });

  it('expires the Stripe checkout and releases stock when cancelling a pending order', async () => {
    fixture.transaction.payment.findMany.mockResolvedValue([
      { gatewayPaymentId: 'cs_test_1' },
    ]);
    fixture.stripe.retrieveCheckoutSession.mockResolvedValue({
      id: 'cs_test_1',
      status: 'open',
      payment_status: 'unpaid',
      url: 'https://checkout.stripe.com/c/pay/cs_test_1',
    });
    fixture.stripe.expireCheckoutSession.mockResolvedValue({
      id: 'cs_test_1',
      status: 'expired',
      payment_status: 'unpaid',
      url: null,
    });

    await expect(service.cancelOrder('order-1', 'user-1')).resolves.toEqual({
      id: 'order-1',
      status: OrderStatus.CANCELLED,
    });

    expect(fixture.stripe.expireCheckoutSession).toHaveBeenCalledWith(
      'cs_test_1',
    );
    expect(fixture.transaction.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'order-1', userId: 'user-1', status: OrderStatus.PENDING },
      data: {
        status: OrderStatus.CANCELLED,
        stockReserved: false,
        stockReservedUntil: null,
      },
    });
    expect(fixture.transaction.product.update).toHaveBeenCalledWith({
      where: { id: 'product-1' },
      data: { stock: { increment: 1 } },
    });
  });

  it('does not cancel an order while Stripe checkout is complete', async () => {
    fixture.transaction.payment.findMany.mockResolvedValue([
      { gatewayPaymentId: 'cs_test_1' },
    ]);
    fixture.stripe.retrieveCheckoutSession.mockResolvedValue({
      id: 'cs_test_1',
      status: 'complete',
      payment_status: 'unpaid',
      url: null,
    });

    await expect(service.cancelOrder('order-1', 'user-1')).rejects.toThrow(
      'Payment is already processing',
    );
    expect(fixture.transaction.order.updateMany).toHaveBeenCalledTimes(1);
    expect(fixture.transaction.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'order-1', userId: 'user-1', status: OrderStatus.PENDING },
      data: { status: OrderStatus.PENDING },
    });
    expect(fixture.transaction.product.update).not.toHaveBeenCalled();
  });
});
