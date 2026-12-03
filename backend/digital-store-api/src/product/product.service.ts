import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { PrismaService } from '../prisma/prisma.service';
import {
  OrderStatus,
  ProductType,
  StoreStatus,
} from '../generated/prisma/enums';
import { releaseExpiredStockReservations } from '../order/stock-reservations';
import type { Prisma } from '../generated/prisma/client';
import {
  ProductImageStorageService,
  type ProductImageFile,
} from './product-image-storage.service';
import { CreateReviewDto } from './dto/create-review.dto';

@Injectable()
export class ProductService {
  private readonly logger = new Logger(ProductService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly imageStorage: ProductImageStorageService,
  ) {}

  async create(
    ownerId: string,
    createProductDto: CreateProductDto,
    imageFiles: readonly ProductImageFile[] = [],
  ) {
    const [store, category] = await Promise.all([
      this.prisma.store.findFirst({
        where: {
          id: createProductDto.storeId,
          ownerId,
          status: StoreStatus.APPROVED,
          isActive: true,
        },
        select: { id: true, ownerId: true },
      }),
      this.prisma.category.findUnique({
        where: { id: createProductDto.categoryId },
        select: { id: true },
      }),
    ]);
    if (!store) {
      throw new NotFoundException('Active approved store not found');
    }
    if (!category) throw new NotFoundException('Product category not found');

    const productType = createProductDto.productType ?? ProductType.DIGITAL;
    const baseData = {
      name: createProductDto.name.trim(),
      description: createProductDto.description.trim(),
      priceCents: createProductDto.priceCents,
      active: createProductDto.active,
      productType,
    };

    let productData: Omit<
      Prisma.ProductCreateInput,
      'seller' | 'category' | 'store'
    >;
    if (productType === ProductType.DIGITAL) {
      const filePath = createProductDto.filePath?.trim();
      if (!filePath) {
        throw new BadRequestException('Digital products require a file path');
      }

      productData = {
        ...baseData,
        filePath,
        stock: null,
        shippingAvailable: false,
        pickupAvailable: false,
        shippingFeeCents: null,
        pickupInstructions: null,
      };
    } else {
      const stock = createProductDto.stock;
      const shippingAvailable = createProductDto.shippingAvailable === true;
      const pickupAvailable = createProductDto.pickupAvailable === true;
      const shippingFeeCents = createProductDto.shippingFeeCents;
      const pickupInstructions = createProductDto.pickupInstructions?.trim();

      if (typeof stock !== 'number' || !Number.isInteger(stock) || stock < 0) {
        throw new BadRequestException('Physical products require valid stock');
      }
      if (!shippingAvailable && !pickupAvailable) {
        throw new BadRequestException(
          'Physical products require a delivery or pickup option',
        );
      }
      if (
        shippingAvailable &&
        (typeof shippingFeeCents !== 'number' ||
          !Number.isInteger(shippingFeeCents) ||
          shippingFeeCents < 0)
      ) {
        throw new BadRequestException(
          'Shipped products require a valid shipping fee',
        );
      }
      if (pickupAvailable && !pickupInstructions) {
        throw new BadRequestException(
          'Pickup products require pickup instructions',
        );
      }

      productData = {
        ...baseData,
        filePath: null,
        stock,
        shippingAvailable,
        pickupAvailable,
        shippingFeeCents: shippingAvailable ? shippingFeeCents : null,
        pickupInstructions: pickupAvailable ? pickupInstructions : null,
      };
    }

    const images = await this.imageStorage.uploadProductImages(imageFiles);
    try {
      return await this.prisma.product.create({
        data: {
          ...productData,
          images,
          seller: { connect: { id: store.ownerId } },
          store: { connect: { id: store.id } },
          category: { connect: { id: category.id } },
        },
      });
    } catch (error) {
      if (images.length > 0) {
        try {
          await this.imageStorage.removeProductImages(images);
        } catch (cleanupError) {
          this.logger.error(
            'Failed to remove product images after product creation failed',
            cleanupError,
          );
        }
      }
      throw error;
    }
  }

  async findAll() {
    await releaseExpiredStockReservations(this.prisma);
    const products = await this.prisma.product.findMany({
      where: {
        active: true,
        store: { status: StoreStatus.APPROVED, isActive: true },
      },
      include: {
        category: true,
        seller: { select: { id: true, name: true } },
        store: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return (await this.addMetrics(products)).map((product) =>
      this.withoutPrivateAssetPath(product),
    );
  }

  async findOne(id: string) {
    await releaseExpiredStockReservations(this.prisma);
    const product = await this.prisma.product.findFirst({
      where: {
        id,
        active: true,
        store: { status: StoreStatus.APPROVED, isActive: true },
      },
      include: {
        category: true,
        seller: { select: { id: true, name: true } },
        store: { select: { id: true, name: true, slug: true } },
      },
    });
    if (!product) throw new NotFoundException('Product not found');
    return this.withoutPrivateAssetPath((await this.addMetrics([product]))[0]);
  }

  async findBestSelling(rawLimit?: string) {
    const limit = this.parseLimit(rawLimit);
    const sales = await this.prisma.order.groupBy({
      by: ['productId'],
      where: {
        status: OrderStatus.PAID,
        product: {
          active: true,
          store: { status: StoreStatus.APPROVED, isActive: true },
        },
      },
      _count: { productId: true },
      orderBy: { _count: { productId: 'desc' } },
      take: limit,
    });
    const salesCounts = new Map(
      sales.map(({ productId, _count }) => [productId, _count.productId]),
    );
    return this.findProductsInOrder(
      sales.map(({ productId }) => productId),
      salesCounts,
    );
  }

  async findTopRated(rawLimit?: string) {
    const limit = this.parseLimit(rawLimit);
    const ratings = await this.prisma.review.groupBy({
      by: ['productId'],
      where: {
        product: {
          active: true,
          store: { status: StoreStatus.APPROVED, isActive: true },
        },
      },
      _avg: { rating: true },
      _count: { rating: true },
      orderBy: [{ _avg: { rating: 'desc' } }, { _count: { rating: 'desc' } }],
      take: limit,
    });
    const products = await this.findProductsInOrder(
      ratings.map(({ productId }) => productId),
    );
    const ratingByProduct = new Map(
      ratings.map(({ productId, _avg, _count }) => [
        productId,
        { averageRating: _avg.rating, reviewsCount: _count.rating },
      ]),
    );
    return products.map((product) => ({
      ...product,
      ...ratingByProduct.get(product.id),
    }));
  }

  async findRelated(id: string, rawLimit?: string) {
    const limit = this.parseLimit(rawLimit);
    const product = await this.prisma.product.findFirst({
      where: {
        id,
        active: true,
        store: { status: StoreStatus.APPROVED, isActive: true },
      },
      select: { id: true, categoryId: true },
    });
    if (!product) throw new NotFoundException('Product not found');

    const related = await this.prisma.product.findMany({
      where: {
        active: true,
        store: { status: StoreStatus.APPROVED, isActive: true },
        categoryId: product.categoryId,
        id: { not: product.id },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        category: true,
        seller: { select: { id: true, name: true } },
        store: { select: { id: true, name: true, slug: true } },
      },
    });
    return (await this.addMetrics(related)).map((item) =>
      this.withoutPrivateAssetPath(item),
    );
  }

  async createReview(productId: string, userId: string, dto: CreateReviewDto) {
    const [product, user] = await Promise.all([
      this.prisma.product.findFirst({
        where: {
          id: productId,
          active: true,
          store: { status: StoreStatus.APPROVED, isActive: true },
        },
        select: { id: true, active: true },
      }),
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true },
      }),
    ]);
    if (!product?.active) throw new NotFoundException('Product not found');
    if (!user) throw new NotFoundException('User not found');

    try {
      return await this.prisma.review.create({
        data: {
          productId,
          userId,
          rating: dto.rating,
          comment: dto.comment?.trim() || null,
        },
        include: { user: { select: { id: true, name: true } } },
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        throw new ConflictException(
          'This user has already reviewed this product',
        );
      }
      throw error;
    }
  }

  async findReviews(productId: string) {
    const product = await this.prisma.product.findFirst({
      where: {
        id: productId,
        store: { status: StoreStatus.APPROVED, isActive: true },
      },
      select: { id: true },
    });
    if (!product) throw new NotFoundException('Product not found');
    return this.prisma.review.findMany({
      where: { productId },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, name: true } } },
    });
  }

  private parseLimit(rawLimit?: string) {
    const limit = rawLimit === undefined ? 10 : Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException(
        'Limit must be an integer between 1 and 100',
      );
    }
    return limit;
  }

  private async findProductsInOrder(
    ids: string[],
    salesCounts?: Map<string, number>,
  ) {
    if (ids.length === 0) return [];
    const products = await this.prisma.product.findMany({
      where: {
        id: { in: ids },
        active: true,
        store: { status: StoreStatus.APPROVED, isActive: true },
      },
      include: {
        category: true,
        seller: { select: { id: true, name: true } },
        store: { select: { id: true, name: true, slug: true } },
      },
    });
    const orderedProducts = ids
      .map((id) => products.find((product) => product.id === id))
      .filter((product) => product !== undefined);
    return (await this.addMetrics(orderedProducts, salesCounts)).map(
      (product) => this.withoutPrivateAssetPath(product),
    );
  }

  private withoutPrivateAssetPath<
    T extends { filePath?: string | null; sellerId?: string },
  >(product: T) {
    const {
      filePath: _filePath,
      sellerId: _sellerId,
      ...publicProduct
    } = product;
    return publicProduct;
  }

  private async addMetrics<T extends { id: string }>(
    products: T[],
    salesCounts?: Map<string, number>,
  ) {
    const ids = products.map(({ id }) => id);
    if (ids.length === 0) return [];
    const [sales, ratings] = await Promise.all([
      salesCounts
        ? Promise.resolve([])
        : this.prisma.order.groupBy({
            by: ['productId'],
            where: { productId: { in: ids }, status: OrderStatus.PAID },
            _count: { productId: true },
          }),
      this.prisma.review.groupBy({
        by: ['productId'],
        where: { productId: { in: ids } },
        _avg: { rating: true },
        _count: { rating: true },
      }),
    ]);
    const salesByProduct =
      salesCounts ??
      new Map(
        sales.map(({ productId, _count }) => [productId, _count.productId]),
      );
    const ratingsByProduct = new Map(
      ratings.map(({ productId, _avg, _count }) => [
        productId,
        { averageRating: _avg.rating, reviewsCount: _count.rating },
      ]),
    );
    return products.map((product) => ({
      ...product,
      salesCount: salesByProduct.get(product.id) ?? 0,
      averageRating: ratingsByProduct.get(product.id)?.averageRating ?? null,
      reviewsCount: ratingsByProduct.get(product.id)?.reviewsCount ?? 0,
    }));
  }

  async update(id: string, dto: UpdateProductDto, ownerId: string) {
    const product = await this.prisma.product.findFirst({
      where: {
        id,
        store: { ownerId, status: StoreStatus.APPROVED },
      },
    });
    if (!product) throw new NotFoundException('Product not found');
    if (dto.storeId && dto.storeId !== product.storeId) {
      throw new BadRequestException('Products cannot be moved between stores');
    }

    const productType = dto.productType ?? product.productType;
    const stock = dto.stock ?? product.stock;
    const shippingAvailable =
      dto.shippingAvailable ?? product.shippingAvailable;
    const pickupAvailable = dto.pickupAvailable ?? product.pickupAvailable;
    const shippingFeeCents =
      dto.shippingFeeCents ?? product.shippingFeeCents ?? undefined;
    const pickupInstructions =
      dto.pickupInstructions?.trim() ?? product.pickupInstructions ?? undefined;
    const filePath = dto.filePath?.trim() ?? product.filePath ?? undefined;

    if (productType === ProductType.DIGITAL && !filePath) {
      throw new BadRequestException('Digital products require a file path');
    }
    if (productType === ProductType.PHYSICAL) {
      if (stock === null || !Number.isInteger(stock) || stock < 0) {
        throw new BadRequestException('Physical products require valid stock');
      }
      if (!shippingAvailable && !pickupAvailable) {
        throw new BadRequestException(
          'Physical products require a delivery or pickup option',
        );
      }
      if (
        shippingAvailable &&
        (shippingFeeCents === undefined ||
          !Number.isInteger(shippingFeeCents) ||
          shippingFeeCents < 0)
      ) {
        throw new BadRequestException(
          'Shipped products require a valid shipping fee',
        );
      }
      if (pickupAvailable && !pickupInstructions) {
        throw new BadRequestException(
          'Pickup products require pickup instructions',
        );
      }
    }

    if (dto.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: dto.categoryId },
        select: { id: true },
      });
      if (!category) throw new NotFoundException('Product category not found');
    }

    return this.prisma.product.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description.trim() }
          : {}),
        ...(dto.priceCents !== undefined ? { priceCents: dto.priceCents } : {}),
        ...(dto.active !== undefined ? { active: dto.active } : {}),
        ...(dto.categoryId
          ? { category: { connect: { id: dto.categoryId } } }
          : {}),
        ...(dto.productType !== undefined ? { productType } : {}),
        ...(productType === ProductType.DIGITAL
          ? {
              filePath,
              stock: null,
              shippingAvailable: false,
              pickupAvailable: false,
              shippingFeeCents: null,
              pickupInstructions: null,
            }
          : {
              ...(dto.stock !== undefined ? { stock } : {}),
              shippingAvailable,
              pickupAvailable,
              shippingFeeCents: shippingAvailable ? shippingFeeCents : null,
              pickupInstructions: pickupAvailable ? pickupInstructions : null,
              filePath: null,
            }),
      },
    });
  }

  async remove(id: string, ownerId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      select: { store: { select: { ownerId: true } } },
    });
    if (!product) throw new NotFoundException('Product not found');
    if (product.store.ownerId !== ownerId) {
      throw new NotFoundException('Product not found');
    }
    return this.prisma.product.update({
      where: { id },
      data: { active: false },
    });
  }
}
