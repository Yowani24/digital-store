import { Module } from '@nestjs/common';
import { PaymentEventService } from './payment-event.service';
import { PaymentEventController } from './payment-event.controller';

@Module({
  controllers: [PaymentEventController],
  providers: [PaymentEventService],
})
export class PaymentEventModule {}
