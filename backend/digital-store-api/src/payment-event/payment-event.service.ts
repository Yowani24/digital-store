import { Injectable } from '@nestjs/common';
import { CreatePaymentEventDto } from './dto/create-payment-event.dto';
import { UpdatePaymentEventDto } from './dto/update-payment-event.dto';

@Injectable()
export class PaymentEventService {
  create(createPaymentEventDto: CreatePaymentEventDto) {
    return 'This action adds a new paymentEvent';
  }

  findAll() {
    return `This action returns all paymentEvent`;
  }

  findOne(id: number) {
    return `This action returns a #${id} paymentEvent`;
  }

  update(id: number, updatePaymentEventDto: UpdatePaymentEventDto) {
    return `This action updates a #${id} paymentEvent`;
  }

  remove(id: number) {
    return `This action removes a #${id} paymentEvent`;
  }
}
