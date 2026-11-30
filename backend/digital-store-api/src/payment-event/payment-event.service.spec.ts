import { Test, TestingModule } from '@nestjs/testing';
import { PaymentEventService } from './payment-event.service';

describe('PaymentEventService', () => {
  let service: PaymentEventService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PaymentEventService],
    }).compile();

    service = module.get<PaymentEventService>(PaymentEventService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
