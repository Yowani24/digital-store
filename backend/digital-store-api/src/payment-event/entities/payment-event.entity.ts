import { Payment } from '../../payment/entities/payment.entity';
import { PaymentStatus } from '../dto/create-payment-event.dto';

export class PaymentEvent {
  id: string;
  paymentId: string;
  payment?: Payment;

  source: string;
  fromStatus: PaymentStatus | null;
  toStatus: PaymentStatus;

  externalId: string | null;
  createdAt: Date;
}
