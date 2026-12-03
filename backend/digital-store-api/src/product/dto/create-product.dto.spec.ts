import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ProductType } from '../../generated/prisma/enums';
import { CreateProductDto } from './create-product.dto';

describe('CreateProductDto', () => {
  it('transforms multipart numeric and boolean fields before validation', async () => {
    const dto = plainToInstance(CreateProductDto, {
      storeId: 'store-1',
      categoryId: 'category-1',
      name: 'Camera',
      description: 'Compact camera',
      priceCents: '12000',
      productType: ProductType.PHYSICAL,
      stock: '5',
      shippingAvailable: 'true',
      pickupAvailable: 'false',
      shippingFeeCents: '0',
    });

    expect(dto.priceCents).toBe(12000);
    expect(dto.shippingAvailable).toBe(true);
    expect(dto.pickupAvailable).toBe(false);
    await expect(validate(dto)).resolves.toHaveLength(0);
  });
});
