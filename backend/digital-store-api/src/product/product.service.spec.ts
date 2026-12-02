import { BadRequestException } from '@nestjs/common';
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
  let uploadProductImages: jest.Mock;
  let removeProductImages: jest.Mock;

  beforeEach(async () => {
    productCreate = jest.fn();
    uploadProductImages = jest.fn().mockResolvedValue([]);
    removeProductImages = jest.fn().mockResolvedValue(undefined);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductService,
        {
          provide: PrismaService,
          useValue: { product: { create: productCreate } },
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
    await service.create({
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
      {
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
      service.create({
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
});
