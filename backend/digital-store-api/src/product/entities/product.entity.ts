import { Order } from '../../order/entities/order.entity';
import { ProductType } from '../../generated/prisma/enums';

export class Product {
  id: string;
  sellerId: string;
  categoryId: string;
  name: string;
  description: string;
  priceCents: number;
  productType: ProductType;
  filePath: string | null;
  stock: number | null;
  shippingAvailable: boolean;
  pickupAvailable: boolean;
  shippingFeeCents: number | null;
  pickupInstructions: string | null;
  images: string[];
  active: boolean;
  createdAt: Date;
  salesCount?: number;
  averageRating?: number | null;
  reviewsCount?: number;

  orders?: Order[];
}
