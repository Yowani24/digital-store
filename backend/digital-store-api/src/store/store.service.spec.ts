import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { StoreStatus } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { StoreDataCryptoService } from './store-data-crypto.service';
import { StoreService } from './store.service';

describe('StoreService', () => {
  let service: StoreService;
  let storeCreate: jest.Mock;
  let storeFindFirst: jest.Mock;
  let storeFindUnique: jest.Mock;
  let storeFindMany: jest.Mock;
  let storeUpdate: jest.Mock;
  let storeCount: jest.Mock;
  let auditCreate: jest.Mock;
  let additionalRequestFindFirst: jest.Mock;
  let slugHistoryFindUnique: jest.Mock;
  let productFindMany: jest.Mock;
  let orderGroupBy: jest.Mock;
  let reviewGroupBy: jest.Mock;

  beforeEach(async () => {
    process.env.STORE_DATA_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString(
      'base64',
    );
    storeCreate = jest.fn();
    storeFindFirst = jest.fn();
    storeFindUnique = jest.fn();
    storeFindMany = jest.fn();
    storeUpdate = jest.fn();
    storeCount = jest.fn().mockResolvedValue(0);
    auditCreate = jest.fn().mockResolvedValue({});
    additionalRequestFindFirst = jest.fn().mockResolvedValue(null);
    slugHistoryFindUnique = jest.fn().mockResolvedValue(null);
    productFindMany = jest.fn().mockResolvedValue([]);
    orderGroupBy = jest.fn().mockResolvedValue([]);
    reviewGroupBy = jest.fn().mockResolvedValue([]);

    const transaction = {
      user: {
        findUnique: jest.fn().mockResolvedValue({ id: 'owner-1' }),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      store: {
        create: storeCreate,
        count: storeCount,
        findFirst: storeFindFirst,
        findUnique: storeFindUnique,
        findMany: storeFindMany,
        update: storeUpdate,
        updateMany: jest.fn(),
      },
      storeSlugHistory: { findUnique: slugHistoryFindUnique },
      storeAudit: { create: auditCreate, findMany: jest.fn() },
      additionalStoreRequest: {
        findFirst: additionalRequestFindFirst,
        create: jest.fn(),
      },
      $queryRaw: jest.fn(),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StoreService,
        StoreDataCryptoService,
        {
          provide: PrismaService,
          useValue: {
            ...transaction,
            product: { findMany: productFindMany },
            order: { groupBy: orderGroupBy },
            review: { groupBy: reviewGroupBy },
            $transaction: (callback: (tx: typeof transaction) => unknown) =>
              callback(transaction),
          },
        },
      ],
    }).compile();

    service = module.get<StoreService>(StoreService);
  });

  afterEach(() => {
    delete process.env.STORE_DATA_ENCRYPTION_KEY;
  });

  it('encrypts legal, address, document, and payout data in store drafts', async () => {
    storeCreate.mockImplementation(({ data }) =>
      Promise.resolve({
        id: 'store-1',
        ...data,
        status: StoreStatus.DRAFT,
        isActive: false,
        rejectionReason: null,
        reviewedAt: null,
        approvedAt: null,
        suspendedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );

    const result = await service.createDraft('owner-1', {
      name: ' Loja Açai ',
      description: 'Produtos naturais',
      legalName: 'Loja Exemplo Ltda',
      document: '529.982.247-25',
      address: {
        postalCode: '01001000',
        street: 'Rua Secreta',
        number: '42',
        neighborhood: 'Centro',
        city: 'São Paulo',
        state: 'SP',
      },
      payout: {
        holderName: 'Loja Exemplo',
        keyType: 'EMAIL',
        key: 'payments@example.invalid',
      },
    });

    const persisted = storeCreate.mock.calls[0][0].data;
    expect(persisted.normalizedName).toBe('loja acai');
    expect(persisted.slug).toBe('loja-acai');
    expect(persisted.documentHash).not.toContain('52998224725');
    expect(persisted.documentEncrypted).not.toContain('52998224725');
    expect(persisted.addressEncrypted).not.toContain('Rua Secreta');
    expect(persisted.payoutEncrypted).not.toContain('payments@example.invalid');
    expect(result).not.toHaveProperty('documentEncrypted');
    expect(result).not.toHaveProperty('payoutEncrypted');
    expect(auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'STORE_DRAFT_CREATED' }),
      }),
    );
  });

  it('requires an approved additional-store grant after the first store', async () => {
    storeCount.mockResolvedValue(1);

    await expect(
      service.createDraft('owner-1', {
        name: 'Second store',
        legalName: 'Example Ltda',
        document: '52998224725',
        address: {
          postalCode: '01001000',
          street: 'Rua A',
          number: '1',
          neighborhood: 'Centro',
          city: 'São Paulo',
          state: 'SP',
        },
        payout: {
          holderName: 'Example Ltda',
          keyType: 'EMAIL',
          key: 'payments@example.invalid',
        },
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(storeCreate).not.toHaveBeenCalled();
  });

  it('does not disclose or return a store belonging to another user', async () => {
    storeFindUnique.mockResolvedValue({
      id: 'store-1',
      ownerId: 'owner-2',
    });

    await expect(service.getMine('owner-1', 'store-1')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('approves only stores in the pending-review state and records the actor', async () => {
    storeFindUnique.mockResolvedValue({
      id: 'store-1',
      ownerId: 'owner-1',
      status: StoreStatus.PENDING_REVIEW,
    });
    storeUpdate.mockResolvedValue({
      id: 'store-1',
      ownerId: 'owner-1',
      name: 'Store',
      slug: 'store',
      description: null,
      legalName: 'Example Ltda',
      status: StoreStatus.APPROVED,
      isActive: false,
      rejectionReason: null,
      reviewedAt: new Date(),
      approvedAt: new Date(),
      suspendedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await service.approveStore('admin-1', 'store-1');

    expect(storeUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'store-1' },
        data: expect.objectContaining({
          status: StoreStatus.APPROVED,
          reviewedById: 'admin-1',
        }),
      }),
    );
    expect(auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: 'admin-1',
          action: 'STORE_APPROVED',
        }),
      }),
    );
  });

  it('rejects invalid store state transitions', async () => {
    storeFindUnique.mockResolvedValue({
      id: 'store-1',
      ownerId: 'owner-1',
      status: StoreStatus.APPROVED,
    });

    await expect(service.approveStore('admin-1', 'store-1')).rejects.toThrow(
      ConflictException,
    );
    expect(storeUpdate).not.toHaveBeenCalled();
  });

  it('only serves approved, active stores from the public endpoint', async () => {
    const publicView = {
      id: 'store-1',
      name: 'Public store',
      slug: 'public-store',
      description: null,
      createdAt: new Date(),
    };
    storeFindFirst.mockResolvedValue(publicView);

    const result = await service.publicStore('public-store');

    expect(storeFindFirst).toHaveBeenCalledWith({
      where: {
        slug: 'public-store',
        status: StoreStatus.APPROVED,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        createdAt: true,
      },
    });

    expect(result).toEqual(publicView);
    expect(result).not.toHaveProperty('documentEncrypted');
    expect(result).not.toHaveProperty('payoutEncrypted');
  });

  it('returns public store product sales and rating metrics without private fields', async () => {
    storeFindFirst.mockResolvedValue({
      id: 'store-1',
      name: 'Public store',
      slug: 'public-store',
      description: null,
      createdAt: new Date(),
    });
    productFindMany.mockResolvedValue([
      {
        id: 'product-1',
        name: 'Product',
        filePath: 'private/files/product.pdf',
        sellerId: 'owner-1',
        category: { id: 'category-1', name: 'E-book' },
        store: { id: 'store-1', name: 'Public store', slug: 'public-store' },
      },
    ]);
    orderGroupBy.mockResolvedValue([
      { productId: 'product-1', _count: { productId: 3 } },
    ]);
    reviewGroupBy.mockResolvedValue([
      {
        productId: 'product-1',
        _avg: { rating: 4.5 },
        _count: { rating: 2 },
      },
    ]);

    const products = await service.publicProducts('public-store');
    expect(products).toEqual([
      expect.objectContaining({
        id: 'product-1',
        salesCount: 3,
        averageRating: 4.5,
        reviewsCount: 2,
      }),
    ]);
    const [product] = products;
    expect(product).not.toHaveProperty('filePath');
    expect(product).not.toHaveProperty('sellerId');
  });

  it('resolves an old public slug to the store canonical slug', async () => {
    storeFindFirst.mockResolvedValue(null);
    slugHistoryFindUnique.mockResolvedValue({
      store: {
        id: 'store-1',
        name: 'Renamed store',
        slug: 'renamed-store',
        description: null,
        createdAt: new Date(),
        status: StoreStatus.APPROVED,
        isActive: true,
      },
    });

    await expect(service.publicStore('old-store-name')).resolves.toEqual(
      expect.objectContaining({ slug: 'renamed-store' }),
    );
  });
});
