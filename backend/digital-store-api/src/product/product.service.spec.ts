import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ProductType } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { ProductService } from './product.service';

describe('ProductService', () => {
  let service: ProductService;
  let productCreate: jest.Mock;

  beforeEach(async () => {
    productCreate = jest.fn();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductService,
        {
          provide: PrismaService,
          useValue: { product: { create: productCreate } },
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
      }),
    });
  });

  it('rejects physical products without a fulfillment option', () => {
    expect(() =>
      service.create({
        name: 'Camera',
        description: 'Compact camera',
        priceCents: 12000,
        productType: ProductType.PHYSICAL,
        stock: 5,
        shippingAvailable: false,
        pickupAvailable: false,
      }),
    ).toThrow(BadRequestException);

    expect(productCreate).not.toHaveBeenCalled();
  });
});
