import { api } from "@/lib/http";
import type { ShippingAddress } from "@/service/order/order-interface";

export async function getShippingAddress(): Promise<ShippingAddress | null> {
  return api.get<ShippingAddress | null>("/user/shipping-address", {
    cache: "no-store",
  });
}

export async function saveShippingAddress(
  address: ShippingAddress,
): Promise<ShippingAddress> {
  return api.put<ShippingAddress>("/user/shipping-address", address);
}
