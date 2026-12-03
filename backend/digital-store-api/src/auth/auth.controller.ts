import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from './decorators/current-user.decorator';
import type { AuthenticatedIdentity } from '../security/request-identity';

@Controller('api/v1')
export class AuthController {
  @Get('me')
  getProfile(@CurrentUser() user: AuthenticatedIdentity) {
    return user;
  }
}
