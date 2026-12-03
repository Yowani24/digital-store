import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import type { Request } from 'express';

export interface AuthenticatedIdentity {
  id: string;
  authId?: string;
  email?: string;
  emailConfirmedAt?: Date | null;
  avatarUrl?: string | null;
  providers?: string[];
  role?: string;
  roles?: string[];
}

export type AuthenticatedRequest = Request & { user?: AuthenticatedIdentity };

@Injectable()
export class AuthenticatedIdentityGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.user || typeof request.user.id !== 'string') {
      throw new UnauthorizedException('Authentication is required');
    }
    return true;
  }
}

@Injectable()
export class StoreAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const identity = request.user;
    if (identity?.role !== 'ADMIN' && !identity?.roles?.includes('ADMIN')) {
      throw new ForbiddenException('Administrator access is required');
    }
    return true;
  }
}
