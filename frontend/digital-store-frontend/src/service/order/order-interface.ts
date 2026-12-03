import { ProductInterface } from "../product/product-interface";

export type OrderStatus =
  | "PENDING"
  | "PAID"
  | "CANCELLED"
  | "EXPIRED"
  | "REFUNDED";
export type FulfillmentMethod = "DIGITAL" | "SHIPPING" | "PICKUP";

export interface ShippingAddress {
  postalCode: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
}

export type PaymentStatus =
  | "PENDING"
  | "APPROVED"
  | "DECLINED"
  | "FAILED"
  | "CANCELLED"
  | "EXPIRED"
  | "REFUNDED";

export interface Payment {
  status: PaymentStatus;
}

export interface OrderInterface {
  id: string;
  productId: string;
  customerName: string;
  customerEmail: string;
  fulfillmentMethod: FulfillmentMethod;
  shippingAddress?: ShippingAddress | null;
  totalCents: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  product: ProductInterface;
  payments: Payment[];
}
