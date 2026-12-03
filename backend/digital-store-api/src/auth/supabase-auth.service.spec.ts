import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { SignJWT } from 'jose';
import { SupabaseAuthService } from './supabase-auth.service';
import { UserService } from '../user/user.service';

const issuer = 'https://project.supabase.co/auth/v1';
const secret = new TextEncoder().encode('test-only-secret-with-enough-bytes');

async function createToken(
  options: {
    issuer?: string;
    audience?: string;
    secret?: Uint8Array;
    expiresAt?: number;
    omitExpiration?: boolean;
  } = {},
) {
  const token = new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject('auth-user-1')
    .setIssuer(options.issuer ?? issuer)
    .setAudience(options.audience ?? 'authenticated')
    .setIssuedAt();
  if (!options.omitExpiration) {
    token.setExpirationTime(options.expiresAt ?? '1h');
  }
  return token.sign(options.secret ?? secret);
}

describe('SupabaseAuthService', () => {
  let service: SupabaseAuthService;
  let syncProfile: jest.Mock;
  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    syncProfile = jest.fn().mockResolvedValue({
      id: 'local-user-1',
      authId: 'auth-user-1',
      name: 'Ana',
      email: 'ana@example.com',
      emailConfirmedAt: new Date('2026-12-01T10:00:00.000Z'),
      role: 'USUARIO',
      avatarUrl: null,
      providers: ['email'],
      createdAt: new Date('2026-12-01T10:00:00.000Z'),
      updatedAt: new Date('2026-12-01T10:00:00.000Z'),
    });
    const config = {
      get: (name: string) =>
        ({
          SUPABASE_URL: 'https://project.supabase.co',
          SUPABASE_ANON_KEY: 'public-anon-key',
          SUPABASE_JWT_SECRET: 'test-only-secret-with-enough-bytes',
        })[name],
    };
    service = new SupabaseAuthService(
      config as never,
      { syncAuthenticatedProfile: syncProfile } as unknown as UserService,
    );
    fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          id: 'auth-user-1',
          email: 'ANA@example.com',
          email_confirmed_at: '2026-12-01T10:00:00.000Z',
          user_metadata: { name: 'Ana' },
          app_metadata: { provider: 'email', providers: ['email'] },
        }),
        { status: 200 },
      ),
    );
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('validates the JWT and syncs a confirmed Supabase user', async () => {
    const token = await createToken();

    const user = await service.authenticate(token);

    expect(user).toEqual(
      expect.objectContaining({
        id: 'local-user-1',
        authId: 'auth-user-1',
        role: 'USUARIO',
      }),
    );
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://project.supabase.co/auth/v1/user',
      expect.objectContaining({
        headers: expect.objectContaining({
          apikey: 'public-anon-key',
          Authorization: `Bearer ${token}`,
        }),
      }),
    );
    expect(syncProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        authId: 'auth-user-1',
        email: 'ANA@example.com',
        providers: ['email'],
      }),
    );
  });

  it('rejects malformed, expired, incorrectly signed, and wrong-claim tokens', async () => {
    const invalidTokens = [
      'not-a-jwt',
      await createToken({ expiresAt: Math.floor(Date.now() / 1000) - 30 }),
      await createToken({ omitExpiration: true }),
      await createToken({ secret: new TextEncoder().encode('wrong-secret') }),
      await createToken({ issuer: 'https://attacker.example/auth/v1' }),
      await createToken({ audience: 'anon' }),
    ];

    for (const token of invalidTokens) {
      await expect(service.authenticate(token)).rejects.toThrow(
        UnauthorizedException,
      );
    }

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(syncProfile).not.toHaveBeenCalled();
  });

  it('does not create profiles when Supabase has not confirmed the email', async () => {
    fetchSpy.mockResolvedValue(
      new Response(
        JSON.stringify({
          id: 'auth-user-1',
          email: 'ana@example.com',
          email_confirmed_at: null,
        }),
        { status: 200 },
      ),
    );

    await expect(service.authenticate(await createToken())).rejects.toThrow(
      ForbiddenException,
    );
    expect(syncProfile).not.toHaveBeenCalled();
  });
});
