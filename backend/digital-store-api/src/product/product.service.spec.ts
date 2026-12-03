import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ProductType } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import {
  ProductImageStorageService,
  type ProductImageFile,
} from './product-image-storage.service';
import { ProductService } from './product.service';

describe('ProductService', () => {
  let service: ProductService;
  let productCreate: jest.Mock;
  let productFindMany: jest.Mock;
  let productFindUnique: jest.Mock;
  let productFindFirst: jest.Mock;
  let userFindUnique: jest.Mock;
  let storeFindFirst: jest.Mock;
  let categoryFindUnique: jest.Mock;
  let orderGroupBy: jest.Mock;
  let reviewCreate: jest.Mock;
  let reviewGroupBy: jest.Mock;
  let uploadProductImages: jest.Mock;
  let removeProductImages: jest.Mock;

  beforeEach(async () => {
    productCreate = jest.fn();
    productFindMany = jest.fn().mockResolvedValue([]);
    productFindUnique = jest.fn();
    productFindFirst = jest.fn();
    userFindUnique = jest.fn().mockResolvedValue({ id: 'seller-1' });
    storeFindFirst = jest
      .fn()
      .mockResolvedValue({ id: 'store-1', ownerId: 'seller-1' });
    categoryFindUnique = jest.fn().mockResolvedValue({ id: 'category-1' });
    orderGroupBy = jest.fn().mockResolvedValue([]);
    reviewCreate = jest.fn();
    reviewGroupBy = jest.fn().mockResolvedValue([]);
    uploadProductImages = jest.fn().mockResolvedValue([]);
    removeProductImages = jest.fn().mockResolvedValue(undefined);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductService,
        {
          provide: PrismaService,
          useValue: {
            product: {
              create: productCreate,
              findMany: productFindMany,
              findUnique: productFindUnique,
              findFirst: productFindFirst,
            },
            store: { findFirst: storeFindFirst },
            user: { findUnique: userFindUnique },
            category: { findUnique: categoryFindUnique },
            order: { groupBy: orderGroupBy },
            review: { create: reviewCreate, groupBy: reviewGroupBy },
          },
        },
        {
          provide: ProductImageStorageService,
          useValue: { uploadProductImages, removeProductImages },
        },
      ],
    }).compile();

    service = module.get<ProductService>(ProductService);
  });

  it('creates a physical product with the configured stock and fulfillment options', async () => {
    await service.create('seller-1', {
      storeId: 'store-1',
      categoryId: 'category-1',
      name: '  Camera  ',
      description: '  Compact camera  ',
      priceCents: 12000,
      productType: ProductType.PHYSICAL,
      stock: 5,
      shippingAvailable: true,
      pickupAvailable: true,
      shippingFeeCents: 799,
      pickupInstructions: '  Retirada no balcão  ',
    });

    expect(productCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        seller: { connect: { id: 'seller-1' } },
        store: { connect: { id: 'store-1' } },
        category: { connect: { id: 'category-1' } },
        name: 'Camera',
        productType: ProductType.PHYSICAL,
        stock: 5,
        shippingAvailable: true,
        pickupAvailable: true,
        shippingFeeCents: 799,
        pickupInstructions: 'Retirada no balcão',
        filePath: null,
        images: [],
      }),
    });
  });

  it('stores uploaded image URLs on the product', async () => {
    const imageUrl =
      'https://project.supabase.co/storage/v1/object/public/digital-store-products-images/products/image.jpg';
    const imageFile = {
      buffer: Buffer.from('image'),
      mimetype: 'image/jpeg',
    } satisfies ProductImageFile;
    uploadProductImages.mockResolvedValue([imageUrl]);

    await service.create(
      'seller-1',
      {
        storeId: 'store-1',
        categoryId: 'category-1',
        name: 'Camera',
        description: 'Compact camera',
        priceCents: 12000,
        productType: ProductType.PHYSICAL,
        stock: 5,
        shippingAvailable: true,
        pickupAvailable: false,
        shippingFeeCents: 799,
      },
      [imageFile],
    );

    expect(uploadProductImages).toHaveBeenCalledWith([imageFile]);
    expect(productCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({ images: [imageUrl] }),
    });
  });

  it('rejects physical products without a fulfillment option', async () => {
    await expect(
      service.create('seller-1', {
        storeId: 'store-1',
        categoryId: 'category-1',
        name: 'Camera',
        description: 'Compact camera',
        priceCents: 12000,
        productType: ProductType.PHYSICAL,
        stock: 5,
        shippingAvailable: false,
        pickupAvailable: false,
      }),
    ).rejects.toThrow(BadRequestException);

    expect(productCreate).not.toHaveBeenCalled();
  });

  it('only lets the owner create products in their active approved store', async () => {
    storeFindFirst.mockResolvedValue(null);

    await expect(
      service.create('owner-1', {
        storeId: 'store-1',
        categoryId: 'category-1',
        name: 'Course',
        description: 'A course',
        priceCents: 5000,
        filePath: 'private/course.zip',
      }),
    ).rejects.toThrow(NotFoundException);

    expect(storeFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: 'store-1',
          ownerId: 'owner-1',
          status: 'APPROVED',
          isActive: true,
        }),
      }),
    );
    expect(productCreate).not.toHaveBeenCalled();
  });

  it('ranks active products by paid order count', async () => {
    orderGroupBy.mockResolvedValue([
      { productId: 'product-1', _count: { productId: 3 } },
    ]);
    productFindMany.mockResolvedValue([{ id: 'product-1', active: true }]);

    const products = await service.findBestSelling();

    expect(orderGroupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: 'PAID' }),
      }),
    );
    expect(products[0]).toEqual(
      expect.objectContaining({ id: 'product-1', salesCount: 3 }),
    );
  });

  it('creates a review linked to its product and user', async () => {
    productFindFirst.mockResolvedValue({ id: 'product-1', active: true });
    userFindUnique.mockResolvedValue({ id: 'user-1' });

    await service.createReview('product-1', 'user-1', {
      rating: 5,
      comment: '  Great product  ',
    });

    expect(reviewCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          productId: 'product-1',
          userId: 'user-1',
          rating: 5,
          comment: 'Great product',
        },
      }),
    );
  });
});
