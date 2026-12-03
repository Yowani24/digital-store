import { api } from "@/lib/http";

export type CheckoutSession =
  | { url: string; status: "ready" }
  | { url: null; status: "processing" };

const TRUSTED_CHECKOUT_HOSTS = ["checkout.stripe.com"];

export const isTrustedCheckoutUrl = (value: string): boolean => {
  try {
    const { protocol, hostname } = new URL(value);
    return protocol === "https:" && TRUSTED_CHECKOUT_HOSTS.includes(hostname);
  } catch {
    return false;
  }
};

export async function createCheckout(
  orderId: string,
): Promise<CheckoutSession> {
  const session = await api.post<CheckoutSession>(
    `/payment/orders/${encodeURIComponent(orderId)}/checkout`,
    {},
  );

  if (
    session.status === "ready" &&
    (!session.url || !isTrustedCheckoutUrl(session.url))
  ) {
    throw new Error("Não foi possível obter o link de pagamento.");
  }
  return session;
}

export async function cancelOrder(orderId: string): Promise<void> {
  await api.post(
    `/payment/orders/${encodeURIComponent(orderId)}/cancel`,
    {},
  );
}
