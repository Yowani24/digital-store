import { Test, TestingModule } from '@nestjs/testing';
import { PaymentEventController } from './payment-event.controller';
import { PaymentEventService } from './payment-event.service';

describe('PaymentEventController', () => {
  let controller: PaymentEventController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PaymentEventController],
      providers: [PaymentEventService],
    }).compile();

    controller = module.get<PaymentEventController>(PaymentEventController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
