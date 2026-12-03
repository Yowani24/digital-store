import { Transform, type TransformFnParams, Type } from 'class-transformer';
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

const transformBoolean = ({ value }: TransformFnParams): unknown => {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return value;
};

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  storeId: string;

  @IsString()
  @IsNotEmpty()
  categoryId: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @Type(() => Number)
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

  @Type(() => Number)
  @ValidateIf((product) => product.productType === ProductType.PHYSICAL)
  @IsDefined()
  @IsInt()
  @Min(0)
  @Max(2_147_483_647)
  stock?: number;

  @Transform(transformBoolean)
  @ValidateIf((product) => product.productType === ProductType.PHYSICAL)
  @IsDefined()
  @IsBoolean()
  shippingAvailable?: boolean;

  @Transform(transformBoolean)
  @ValidateIf((product) => product.productType === ProductType.PHYSICAL)
  @IsDefined()
  @IsBoolean()
  pickupAvailable?: boolean;

  @Type(() => Number)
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

  @Transform(transformBoolean)
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
