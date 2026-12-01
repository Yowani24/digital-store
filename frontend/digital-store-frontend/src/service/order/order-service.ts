import { api } from "@/lib/http";
import {
  FulfillmentMethod,
  OrderInterface,
  ShippingAddress,
} from "./order-interface";

export interface CreateOrderInput {
  productId: string;
  customerName: string;
  customerEmail: string;
  fulfillmentMethod: FulfillmentMethod;
  shippingAddress?: ShippingAddress;
}
export async function createOrderFn(
  input: CreateOrderInput,
): Promise<OrderInterface> {
  return await api.post<OrderInterface>("/order", input);
}
