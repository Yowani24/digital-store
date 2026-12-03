import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class StoreAddressDto {
  @IsString()
  @Matches(/^\d{8}$/)
  postalCode: string;

  @IsString()
  @IsNotEmpty()
  street: string;

  @IsString()
  @IsNotEmpty()
  number: string;

  @IsOptional()
  @IsString()
  complement?: string;

  @IsString()
  @IsNotEmpty()
  neighborhood: string;

  @IsString()
  @IsNotEmpty()
  city: string;

  @IsString()
  @Length(2, 2)
  @Matches(/^[A-Za-z]{2}$/)
  state: string;
}

export class StorePayoutDto {
  @IsString()
  @IsNotEmpty()
  @Length(2, 80)
  holderName: string;

  @IsString()
  @IsNotEmpty()
  @Length(2, 40)
  keyType: string;

  @IsString()
  @IsNotEmpty()
  @Length(2, 200)
  key: string;
}

export class CreateStoreDto {
  @IsString()
  @MinLength(2)
  @Length(2, 80)
  name: string;

  @IsOptional()
  @IsString()
  @Length(0, 1000)
  description?: string;

  @IsString()
  @MinLength(2)
  @Length(2, 160)
  legalName: string;

  @IsString()
  @Matches(/^[\d./\-\s]+$/)
  document: string;

  @ValidateNested()
  @Type(() => StoreAddressDto)
  address: StoreAddressDto;

  @ValidateNested()
  @Type(() => StorePayoutDto)
  payout: StorePayoutDto;
}

export class AdditionalStoreRequestDto {
  @IsString()
  @MinLength(10)
  @Length(10, 500)
  reason: string;
}

export class StoreDecisionDto {
  @IsOptional()
  @IsString()
  @Length(3, 1000)
  reason?: string;
}

export class ChangeStoreDto {
  @IsOptional()
  @IsString()
  @Length(2, 80)
  name?: string;

  @IsOptional()
  @IsString()
  @Length(0, 1000)
  description?: string;

  @IsOptional()
  @IsString()
  @Length(2, 160)
  legalName?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[\d./\-\s]+$/)
  document?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => StoreAddressDto)
  address?: StoreAddressDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => StorePayoutDto)
  payout?: StorePayoutDto;
}

export class StoreRequestReviewDto {
  @IsString()
  @IsNotEmpty()
  @Length(3, 1000)
  reason: string;
}
