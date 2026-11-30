import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

export type CheckoutOrder = {
  id: string;
  totalCents: number;
  customerEmail: string;
  product: { id: string; name: string };
};

@Injectable()
export class StripeService {
  private readonly stripe: Stripe;
  private readonly frontendUrl: string;
  private readonly webhookSecret: string;

  constructor(private readonly configService: ConfigService) {
    this.stripe = new Stripe(
      this.configService.getOrThrow<string>('STRIPE_SECRET_KEY'),
    );
    this.frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');
    this.webhookSecret = this.configService.getOrThrow<string>(
      'STRIPE_WEBHOOK_SECRET',
    );
  }

  createCheckoutSession(
    order: CheckoutOrder,
  ): Promise<Stripe.Checkout.Session> {
    const productUrl = `${this.frontendUrl}/product/${encodeURIComponent(order.product.id)}`;
    const orderParam = `order=${encodeURIComponent(order.id)}`;

    return this.stripe.checkout.sessions.create({
      mode: 'payment',
      locale: 'pt-BR',
      customer_email: order.customerEmail,
      client_reference_id: order.id,
      metadata: { orderId: order.id },
      payment_intent_data: { metadata: { orderId: order.id } },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'brl',
            unit_amount: order.totalCents,
            product_data: { name: order.product.name },
          },
        },
      ],
      success_url: `${productUrl}?tab=success&${orderParam}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${productUrl}?tab=order&${orderParam}`,
    });
  }

  constructEvent(rawBody: Buffer, signature: string): Stripe.Event {
    return this.stripe.webhooks.constructEvent(
      rawBody,
      signature,
      this.webhookSecret,
    );
  }
}
