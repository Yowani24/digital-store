import {
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedIdentity } from '../security/request-identity';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import type { PaymentStatus } from '../generated/prisma/client';
import { PaymentService } from './payment.service';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('orders/:id/checkout')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  checkout(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedIdentity,
  ) {
    return this.paymentService.createCheckout(id, user.id);
  }

  @Post('orders/:id/cancel')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  cancelOrder(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedIdentity,
  ) {
    return this.paymentService.cancelOrder(id, user.id);
  }

  @Post('webhooks/stripe')
  @Public()
  @SkipThrottle()
  @HttpCode(200)
  async webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    await this.paymentService.handleWebhook(req.rawBody as Buffer, signature);
    return { received: true };
  }

  @Get('payments-list')
  @Roles('ADMIN')
  list(@Query('status') status?: string) {
    return this.paymentService.findAllList(status as PaymentStatus | undefined);
  }

  @Get()
  @Roles('ADMIN')
  findAll() {
    return this.paymentService.findAll();
  }

  @Delete(':id')
  @Roles('ADMIN')
  remove(@Param('id') id: string) {
    return this.paymentService.remove(id);
  }
}
