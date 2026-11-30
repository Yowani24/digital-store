import {
  Body,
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
import type { PaymentStatus } from '../generated/prisma/client';
import { PaymentService } from './payment.service';

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('orders/:id/checkout')
  checkout(@Param('id') id: string) {
    return this.paymentService.createCheckout(id);
  }

  @Post('webhooks/stripe')
  @HttpCode(200)
  async webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    await this.paymentService.handleWebhook(req.rawBody as Buffer, signature);
    return { received: true };
  }

  @Get('payments-list')
  list(@Query('status') status?: string) {
    return this.paymentService.findAllList(status as PaymentStatus | undefined);
  }

  @Get()
  findAll() {
    return this.paymentService.findAll();
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.paymentService.remove(id);
  }
}
