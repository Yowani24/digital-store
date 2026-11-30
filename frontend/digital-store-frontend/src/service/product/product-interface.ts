import { OrderInterface } from "../order/order-interface";

export interface ProductInterface {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  active: boolean;
  filePath: string;
  orders: OrderInterface[];
  createdAt: string;
}
