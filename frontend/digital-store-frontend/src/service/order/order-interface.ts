import { ProductInterface } from "../product/product-interface";

export type OrderStatus = "PENDING" | "PAID" | "CANCELED" | "REFUNDED";

export type PaymentStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "REFUNDED"
  | "CANCELED";

export interface Payment {
  status: PaymentStatus;
}

export interface OrderInterface {
  id: string;
  productId: string;
  customerName: string;
  customerEmail: string;
  totalCents: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  product: ProductInterface;
  payments: Payment[];
}
