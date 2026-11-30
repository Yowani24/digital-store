import { Order } from '../../order/entities/order.entity';

export class Product {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  filePath: string;
  active: boolean;
  createdAt: Date;

  orders?: Order[];
}
