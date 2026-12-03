import { OrderStatus } from '../../generated/prisma/enums';
import { Payment } from '../../payment/entities/payment.entity';
import { Product } from '../../product/entities/product.entity';
import { FulfillmentMethod } from '../../generated/prisma/enums';

export class Order {
  id: string;
  productId: string;
  userId: string;
  product?: Product;

  customerName: string;
  customerEmail: string;
  fulfillmentMethod: FulfillmentMethod;
  shippingAddress: Record<string, string> | null;
  totalCents: number;
  stockReserved: boolean;
  stockReservedUntil: Date | null;

  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;

  payments?: Payment[];
}
