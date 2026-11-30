import { Order } from '../../order/entities/order.entity';
import { PaymentStatus } from '../../payment-event/dto/create-payment-event.dto';
import { PaymentEvent } from '../../payment-event/entities/payment-event.entity';

export class Payment {
  id: string;
  orderId: string;
  order?: Order;

  gateway: string;
  gatewayPaymentId: string | null;
  method: string;
  amountCents: number;

  status: PaymentStatus;
  pixCode: string | null;
  expiresAt: Date | null;
  failureReason: string | null;

  createdAt: Date;
  updatedAt: Date;

  events?: PaymentEvent[];
}
