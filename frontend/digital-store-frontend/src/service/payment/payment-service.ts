import { api } from "@/lib/http";

export interface CheckoutSession {
  url: string;
}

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
  const session = await api.post<Partial<CheckoutSession>>(
    `/payment/orders/${encodeURIComponent(orderId)}/checkout`,
    {},
  );

  if (!session.url || !isTrustedCheckoutUrl(session.url)) {
    throw new Error("Não foi possível obter o link de pagamento.");
  }
  return { url: session.url };
}
