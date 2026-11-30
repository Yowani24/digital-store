import { PartialType } from '@nestjs/mapped-types';
import { CreatePaymentEventDto } from './create-payment-event.dto';

export class UpdatePaymentEventDto extends PartialType(CreatePaymentEventDto) {}
