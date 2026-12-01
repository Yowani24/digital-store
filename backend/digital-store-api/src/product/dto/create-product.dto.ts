import {
  IsBoolean,
  IsDefined,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { ProductType } from '../../generated/prisma/enums';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsInt()
  @Min(0)
  @Max(2_147_483_647)
  priceCents: number;

  @ValidateIf((product) => product.productType !== ProductType.PHYSICAL)
  @IsString()
  @IsNotEmpty()
  filePath?: string | null;

  @IsOptional()
  @IsEnum(ProductType)
  productType?: ProductType;

  @ValidateIf((product) => product.productType === ProductType.PHYSICAL)
  @IsDefined()
  @IsInt()
  @Min(0)
  @Max(2_147_483_647)
  stock?: number;

  @ValidateIf((product) => product.productType === ProductType.PHYSICAL)
  @IsDefined()
  @IsBoolean()
  shippingAvailable?: boolean;

  @ValidateIf((product) => product.productType === ProductType.PHYSICAL)
  @IsDefined()
  @IsBoolean()
  pickupAvailable?: boolean;

  @ValidateIf(
    (product) =>
      product.productType === ProductType.PHYSICAL && product.shippingAvailable,
  )
  @IsDefined()
  @IsInt()
  @Min(0)
  @Max(2_147_483_647)
  shippingFeeCents?: number;

  @ValidateIf(
    (product) =>
      product.productType === ProductType.PHYSICAL && product.pickupAvailable,
  )
  @IsDefined()
  @IsString()
  @IsNotEmpty()
  pickupInstructions?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
