import {
  BadRequestException,
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UsePipes,
  UploadedFiles,
  ValidationPipe,
  UseInterceptors,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../security/request-identity';
import { AuthenticatedIdentityGuard } from '../security/request-identity';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ProductService } from './product.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import {
  MAX_PRODUCT_IMAGES,
  MAX_PRODUCT_IMAGE_SIZE_BYTES,
  PRODUCT_IMAGE_MIME_TYPES,
} from './product-image-storage.service';
import type { ProductImageFile } from './product-image-storage.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { Public } from '../auth/decorators/public.decorator';
import { SkipThrottle, Throttle } from '@nestjs/throttler';

@Controller('product')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Post()
  @UseGuards(AuthenticatedIdentityGuard)
  @UseInterceptors(
    FilesInterceptor('images', MAX_PRODUCT_IMAGES, {
      limits: {
        files: MAX_PRODUCT_IMAGES,
        fileSize: MAX_PRODUCT_IMAGE_SIZE_BYTES,
      },
      fileFilter: (_request, file, callback) => {
        if (!PRODUCT_IMAGE_MIME_TYPES.has(file.mimetype)) {
          callback(
            new BadRequestException(
              'Images must be JPEG, PNG, WebP, or AVIF files',
            ),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  create(
    @Req() request: AuthenticatedRequest,
    @Body() createProductDto: CreateProductDto,
    @UploadedFiles() images: ProductImageFile[] = [],
  ) {
    return this.productService.create(
      request.user!.id,
      createProductDto,
      images,
    );
  }

  @Post(':id/reviews')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @UseGuards(AuthenticatedIdentityGuard)
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  createReview(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: CreateReviewDto,
  ) {
    return this.productService.createReview(id, request.user!.id, dto);
  }

  @Get('analytics/best-selling')
  @Public()
  @SkipThrottle()
  findBestSelling(@Query('limit') limit?: string) {
    return this.productService.findBestSelling(limit);
  }

  @Get('analytics/top-rated')
  @Public()
  @SkipThrottle()
  findTopRated(@Query('limit') limit?: string) {
    return this.productService.findTopRated(limit);
  }

  @Get()
  @Public()
  @SkipThrottle()
  findAll() {
    return this.productService.findAll();
  }

  @Get(':id/related')
  @Public()
  @SkipThrottle()
  findRelated(@Param('id') id: string, @Query('limit') limit?: string) {
    return this.productService.findRelated(id, limit);
  }

  @Get(':id/reviews')
  @Public()
  @SkipThrottle()
  findReviews(@Param('id') id: string) {
    return this.productService.findReviews(id);
  }

  @Get(':id')
  @Public()
  @SkipThrottle()
  findOne(@Param('id') id: string) {
    return this.productService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(AuthenticatedIdentityGuard)
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() updateProductDto: UpdateProductDto,
  ) {
    return this.productService.update(id, updateProductDto, request.user!.id);
  }

  @Delete(':id')
  @UseGuards(AuthenticatedIdentityGuard)
  remove(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.productService.remove(id, request.user!.id);
  }
}
