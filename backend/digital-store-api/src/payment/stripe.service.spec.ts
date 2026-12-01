import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { FulfillmentMethod } from '../generated/prisma/enums';
import { StripeService } from './stripe.service';

describe('StripeService', () => {
  it('charges the flat shipping fee as a separate checkout line item', async () => {
    const module = await Test.createTestingModule({
      providers: [
        StripeService,
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: (key: string) =>
              ({
                STRIPE_SECRET_KEY: 'sk_test_local',
                STRIPE_WEBHOOK_SECRET: 'whsec_local',
                FRONTEND_URL: 'http://localhost:3000',
              })[key],
          },
        },
      ],
    }).compile();
    const service = module.get(StripeService);
    const createSession = jest
      .fn()
      .mockResolvedValue({ url: 'https://stripe.test' });

    Object.defineProperty(service, 'stripe', {
      value: { checkout: { sessions: { create: createSession } } },
    });

    await service.createCheckoutSession({
      id: 'order-1',
      totalCents: 1599,
      customerEmail: 'buyer@example.com',
      fulfillmentMethod: FulfillmentMethod.SHIPPING,
      product: {
        id: 'product-1',
        name: 'Camera',
        priceCents: 1299,
        shippingFeeCents: 300,
      },
    });

    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        line_items: [
          expect.objectContaining({
            price_data: expect.objectContaining({ unit_amount: 1299 }),
          }),
          expect.objectContaining({
            price_data: expect.objectContaining({ unit_amount: 300 }),
          }),
        ],
      }),
    );
  });
});
