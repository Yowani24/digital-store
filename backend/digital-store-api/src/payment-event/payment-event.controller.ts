import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { PaymentEventService } from './payment-event.service';
import { CreatePaymentEventDto } from './dto/create-payment-event.dto';
import { UpdatePaymentEventDto } from './dto/update-payment-event.dto';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('payment-event')
export class PaymentEventController {
  constructor(private readonly paymentEventService: PaymentEventService) {}

  @Post()
  @Roles('ADMIN')
  create(@Body() createPaymentEventDto: CreatePaymentEventDto) {
    return this.paymentEventService.create(createPaymentEventDto);
  }

  @Get()
  @Roles('ADMIN')
  findAll() {
    return this.paymentEventService.findAll();
  }

  @Get(':id')
  @Roles('ADMIN')
  findOne(@Param('id') id: string) {
    return this.paymentEventService.findOne(+id);
  }

  @Patch(':id')
  @Roles('ADMIN')
  update(@Param('id') id: string, @Body() updatePaymentEventDto: UpdatePaymentEventDto) {
    return this.paymentEventService.update(+id, updatePaymentEventDto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  remove(@Param('id') id: string) {
    return this.paymentEventService.remove(+id);
  }
}
