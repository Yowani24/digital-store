import { api } from "@/lib/http";
import { OrderInterface } from "./order-interface";

export interface CreateOrderInput {
  productId: string;
  customerName: string;
  customerEmail: string;
  totalCents: number;
}
export async function createOrderFn(
  input: CreateOrderInput,
): Promise<OrderInterface> {
  return await api.post<OrderInterface>("/order", input);
}
