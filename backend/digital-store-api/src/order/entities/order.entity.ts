import { OrderStatus } from '../../generated/prisma/enums';
import { Payment } from '../../payment/entities/payment.entity';
import { Product } from '../../product/entities/product.entity';

export class Order {
  id: string;
  productId: string;
  product?: Product;

  customerName: string;
  customerEmail: string;
  totalCents: number;

  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;

  payments?: Payment[];
}
