import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class AuthenticatedThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(request: Record<string, unknown>) {
    const user = request.user;
    if (
      typeof user === 'object' &&
      user !== null &&
      'id' in user &&
      typeof user.id === 'string'
    ) {
      return `user:${user.id}`;
    }

    return typeof request.ip === 'string' ? request.ip : 'unknown';
  }
}
