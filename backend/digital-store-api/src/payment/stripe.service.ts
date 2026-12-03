import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { FulfillmentMethod } from '../generated/prisma/enums';

export type CheckoutOrder = {
  id: string;
  totalCents: number;
  customerEmail: string;
  fulfillmentMethod: FulfillmentMethod;
  product: {
    id: string;
    name: string;
    priceCents: number;
    shippingFeeCents: number | null;
  };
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
    this.frontendUrl = this.configService
      .getOrThrow<string>('FRONTEND_URL')
      .replace(/\/+$/, '');
    this.webhookSecret = this.configService.getOrThrow<string>(
      'STRIPE_WEBHOOK_SECRET',
    );
  }

  createCheckoutSession(
    order: CheckoutOrder,
  ): Promise<Stripe.Checkout.Session> {
    const orderParam = `order=${encodeURIComponent(order.id)}`;
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
      {
        quantity: 1,
        price_data: {
          currency: 'brl',
          unit_amount: order.product.priceCents,
          product_data: { name: order.product.name },
        },
      },
    ];

    if (
      order.fulfillmentMethod === FulfillmentMethod.SHIPPING &&
      order.product.shippingFeeCents &&
      order.product.shippingFeeCents > 0
    ) {
      lineItems.push({
        quantity: 1,
        price_data: {
          currency: 'brl',
          unit_amount: order.product.shippingFeeCents,
          product_data: { name: `Frete: ${order.product.name}` },
        },
      });
    }

    return this.stripe.checkout.sessions.create({
      mode: 'payment',
      locale: 'pt-BR',
      customer_email: order.customerEmail,
      client_reference_id: order.id,
      metadata: { orderId: order.id },
      payment_intent_data: { metadata: { orderId: order.id } },
      expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
      line_items: lineItems,
      success_url: `${this.frontendUrl}/account/orders?${orderParam}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${this.frontendUrl}/account/orders?${orderParam}`,
    });
  }

  retrieveCheckoutSession(
    sessionId: string,
  ): Promise<Stripe.Checkout.Session> {
    return this.stripe.checkout.sessions.retrieve(sessionId);
  }

  expireCheckoutSession(
    sessionId: string,
  ): Promise<Stripe.Checkout.Session> {
    return this.stripe.checkout.sessions.expire(sessionId);
  }

  constructEvent(rawBody: Buffer, signature: string): Stripe.Event {
    return this.stripe.webhooks.constructEvent(
      rawBody,
      signature,
      this.webhookSecret,
    );
  }
}
