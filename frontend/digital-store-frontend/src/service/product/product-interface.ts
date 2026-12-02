import { OrderInterface } from "../order/order-interface";

export type ProductType = "DIGITAL" | "PHYSICAL";

export interface ProductInterface {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  productType: ProductType;
  active: boolean;
  filePath: string | null;
  stock: number | null;
  shippingAvailable: boolean;
  pickupAvailable: boolean;
  shippingFeeCents: number | null;
  pickupInstructions: string | null;
  images: string[];
  orders?: Pick<OrderInterface, "id" | "status">[];
  createdAt: string;
}
