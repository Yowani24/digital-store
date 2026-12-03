import {
  Body,
  Controller,
  Get,
  Put,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedIdentity } from '../security/request-identity';
import { ShippingAddressDto } from './dto/shipping-address.dto';
import { UserService } from './user.service';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('shipping-address')
  getShippingAddress(@CurrentUser() user: AuthenticatedIdentity) {
    return this.userService.getShippingAddress(user.id);
  }

  @Put('shipping-address')
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  saveShippingAddress(
    @CurrentUser() user: AuthenticatedIdentity,
    @Body() address: ShippingAddressDto,
  ) {
    return this.userService.saveShippingAddress(user.id, address);
  }
}
