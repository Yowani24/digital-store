import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsInt()
  @Min(0)
  priceCents: number;

  @IsString()
  @IsNotEmpty()
  filePath: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
