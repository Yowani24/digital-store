import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { FulfillmentMethod, ProductType } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { OrderService } from './order.service';
import { releaseExpiredStockReservations } from './stock-reservations';

describe('OrderService', () => {
  let service: OrderService;
  let prisma: {
    order: {
      create: jest.Mock;
      findMany: jest.Mock;
      findFirst: jest.Mock;
      findUnique: jest.Mock;
      updateMany: jest.Mock;
      delete: jest.Mock;
    };
    product: {
      findUnique: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
    };
    user: {
      findUnique: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      order: {
        create: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        delete: jest.fn(),
      },
      product: {
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'user-1',
          name: 'Ana',
          email: 'ana@example.com',
        }),
      },
      $transaction: jest.fn(),
    };
    prisma.$transaction.mockImplementation(
      (callback: (transaction: typeof prisma) => Promise<unknown>) =>
        callback(prisma),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [OrderService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<OrderService>(OrderService);
  });

  it('reserves physical stock and includes the flat shipping fee', async () => {
    prisma.product.findUnique.mockResolvedValue({
      id: 'product-1',
      active: true,
      productType: ProductType.PHYSICAL,
      priceCents: 2500,
      stock: 3,
      shippingAvailable: true,
      pickupAvailable: true,
      shippingFeeCents: 499,
    });

    await service.create(
      {
        productId: 'product-1',
        fulfillmentMethod: FulfillmentMethod.SHIPPING,
        shippingAddress: {
          postalCode: '12345678',
          street: 'Rua A',
          number: '12',
          neighborhood: 'Centro',
          city: 'São Paulo',
          state: 'SP',
        },
      },
      'user-1',
    );

    expect(prisma.product.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ stock: { gt: 0 } }),
        data: { stock: { decrement: 1 } },
      }),
    );
    expect(prisma.order.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'user-1',
          customerName: 'Ana',
          fulfillmentMethod: FulfillmentMethod.SHIPPING,
          totalCents: 2999,
          stockReserved: true,
          shippingAddress: expect.objectContaining({
            postalCode: '12345678',
            state: 'SP',
          }),
        }),
      }),
    );
  });

  it('rejects a physical order without available stock', async () => {
    prisma.product.findUnique.mockResolvedValue({
      id: 'product-1',
      active: true,
      productType: ProductType.PHYSICAL,
      priceCents: 2500,
      stock: 0,
      shippingAvailable: true,
      pickupAvailable: false,
      shippingFeeCents: 499,
    });

    await expect(
      service.create(
        {
          productId: 'product-1',
          fulfillmentMethod: FulfillmentMethod.SHIPPING,
          shippingAddress: {
            postalCode: '12345678',
            street: 'Rua A',
            number: '12',
            neighborhood: 'Centro',
            city: 'São Paulo',
            state: 'SP',
          },
        },
        'user-1',
      ),
    ).rejects.toThrow(BadRequestException);

    expect(prisma.product.updateMany).not.toHaveBeenCalled();
    expect(prisma.order.create).not.toHaveBeenCalled();
  });

  it('rejects orders for unknown users', async () => {
    prisma.product.findUnique.mockResolvedValue({
      id: 'product-1',
      active: true,
      productType: ProductType.DIGITAL,
      priceCents: 2500,
    });
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.create({ productId: 'product-1' }, 'missing-user'),
    ).rejects.toThrow(NotFoundException);

    expect(prisma.order.create).not.toHaveBeenCalled();
  });

  it('limits order listings to the authenticated user', async () => {
    await service.findAll('user-1');

    expect(prisma.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'user-1' } }),
    );
  });

  it('restores stock only once when an order reservation expires', async () => {
    prisma.order.findMany.mockResolvedValue([
      { id: 'order-1', productId: 'product-1' },
    ]);

    await releaseExpiredStockReservations(
      prisma as unknown as PrismaService,
      new Date('2026-12-01T20:00:00.000Z'),
    );

    expect(prisma.order.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: 'order-1',
          stockReserved: true,
        }),
        data: expect.objectContaining({
          stockReserved: false,
        }),
      }),
    );
    expect(prisma.product.update).toHaveBeenCalledWith({
      where: { id: 'product-1' },
      data: { stock: { increment: 1 } },
    });
  });
});
