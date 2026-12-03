import { UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedRequest } from '../../security/request-identity';
import { SupabaseAuthGuard } from './supabase-auth.guard';
import { SupabaseAuthService } from '../supabase-auth.service';

describe('SupabaseAuthGuard', () => {
  function createContext(request: Partial<AuthenticatedRequest>) {
    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({ getRequest: () => request }),
    };
  }

  it('rejects requests without a bearer token', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(false),
    };
    const auth = { authenticate: jest.fn() };
    const guard = new SupabaseAuthGuard(
      reflector as unknown as Reflector,
      auth as unknown as SupabaseAuthService,
    );

    await expect(
      guard.canActivate(
        createContext({ headers: {} } as AuthenticatedRequest) as never,
      ),
    ).rejects.toThrow(UnauthorizedException);
    expect(auth.authenticate).not.toHaveBeenCalled();
  });

  it('attaches the synced profile from a valid token', async () => {
    const profile = { id: 'local-user-1', role: 'USUARIO' };
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(false),
    };
    const auth = { authenticate: jest.fn().mockResolvedValue(profile) };
    const guard = new SupabaseAuthGuard(
      reflector as unknown as Reflector,
      auth as unknown as SupabaseAuthService,
    );
    const request = {
      headers: { authorization: 'Bearer access-token' },
    } as AuthenticatedRequest;

    await expect(
      guard.canActivate(createContext(request) as never),
    ).resolves.toBe(true);
    expect(request.user).toBe(profile);
    expect(auth.authenticate).toHaveBeenCalledWith('access-token');
  });

  it('bypasses authentication only for explicitly public handlers', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(true),
    };
    const auth = { authenticate: jest.fn() };
    const guard = new SupabaseAuthGuard(
      reflector as unknown as Reflector,
      auth as unknown as SupabaseAuthService,
    );

    await expect(
      guard.canActivate(createContext({}) as never),
    ).resolves.toBe(true);
    expect(auth.authenticate).not.toHaveBeenCalled();
  });
});
