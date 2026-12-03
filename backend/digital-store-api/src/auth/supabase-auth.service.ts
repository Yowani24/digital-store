import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createRemoteJWKSet,
  errors as joseErrors,
  jwtVerify,
  type JWTVerifyGetKey,
} from 'jose';
import { UserService } from '../user/user.service';

interface SupabaseAuthUser {
  id: string;
  email?: string;
  email_confirmed_at?: string | null;
  user_metadata?: Record<string, unknown>;
  app_metadata?: {
    provider?: string;
    providers?: unknown;
  };
  identities?: { provider?: string }[] | null;
}

@Injectable()
export class SupabaseAuthService {
  private readonly supabaseUrl: string;
  private readonly anonKey: string;
  private readonly issuer: string;
  private readonly jwtSecret: string | undefined;
  private readonly jwks: JWTVerifyGetKey | undefined;

  constructor(
    config: ConfigService,
    private readonly users: UserService,
  ) {
    this.supabaseUrl =
      config.get<string>('SUPABASE_URL')?.replace(/\/+$/, '') ?? '';
    this.anonKey =
      config.get<string>('SUPABASE_ANON_KEY') ??
      config.get<string>('SUPABASE_PUBLISHABLE_KEY') ??
      '';
    this.issuer = `${this.supabaseUrl}/auth/v1`;
    this.jwtSecret = config.get<string>('SUPABASE_JWT_SECRET');

    const jwksUrl =
      config.get<string>('SUPABASE_JWKS_URL') ??
      (this.supabaseUrl
        ? `${this.supabaseUrl}/auth/v1/.well-known/jwks.json`
        : '');
    this.jwks = jwksUrl
      ? createRemoteJWKSet(new URL(jwksUrl), {
          timeoutDuration: 5000,
          cooldownDuration: 30000,
          cacheMaxAge: 600000,
        })
      : undefined;
  }

  async authenticate(accessToken: string) {
    this.assertConfigured();

    let subject: string;
    try {
      const { payload } = await jwtVerify(
        accessToken,
        this.jwtSecret ? new TextEncoder().encode(this.jwtSecret) : this.jwks!,
        {
          algorithms: this.jwtSecret ? ['HS256'] : undefined,
          issuer: this.issuer,
          audience: 'authenticated',
        },
      );
      if (typeof payload.exp !== 'number' || typeof payload.sub !== 'string') {
        throw new UnauthorizedException('Invalid access token');
      }
      subject = payload.sub;
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      if (
        error instanceof joseErrors.JWKSTimeout ||
        error instanceof TypeError
      ) {
        throw new ServiceUnavailableException(
          'Supabase signing keys are unavailable',
        );
      }
      throw new UnauthorizedException('Invalid or expired access token');
    }

    const authUser = await this.getVerifiedAuthUser(accessToken);
    if (authUser.id !== subject) {
      throw new UnauthorizedException('Access token subject does not match');
    }
    if (!authUser.email || !authUser.email_confirmed_at) {
      throw new ForbiddenException('Email confirmation is required');
    }

    const confirmedAt = new Date(authUser.email_confirmed_at);
    if (Number.isNaN(confirmedAt.getTime())) {
      throw new UnauthorizedException('Invalid email confirmation data');
    }
    const userMetadata = authUser.user_metadata ?? {};
    const providerNames = new Set([
      ...(Array.isArray(authUser.app_metadata?.providers)
        ? authUser.app_metadata.providers.filter(
            (provider): provider is string => typeof provider === 'string',
          )
        : []),
      ...(authUser.app_metadata?.provider
        ? [authUser.app_metadata.provider]
        : []),
      ...(authUser.identities ?? []).flatMap((identity) =>
        typeof identity.provider === 'string' ? [identity.provider] : [],
      ),
    ]);

    const profile = await this.users.syncAuthenticatedProfile({
      authId: authUser.id,
      email: authUser.email,
      name:
        this.stringMetadata(userMetadata.full_name) ??
        this.stringMetadata(userMetadata.name) ??
        authUser.email.split('@')[0],
      avatarUrl:
        this.stringMetadata(userMetadata.avatar_url) ??
        this.stringMetadata(userMetadata.picture) ??
        null,
      emailConfirmedAt: confirmedAt,
      providers: providerNames.size > 0 ? [...providerNames] : ['email'],
    });
    const localAuthId = profile.authId;
    if (localAuthId !== authUser.id) {
      throw new InternalServerErrorException(
        'The local profile is not linked to the authenticated identity',
      );
    }

    return {
      id: profile.id,
      authId: localAuthId,
      name: profile.name,
      email: profile.email,
      emailConfirmedAt: profile.emailConfirmedAt,
      role: profile.role,
      avatarUrl: profile.avatarUrl,
      providers: profile.providers,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
  }

  private async getVerifiedAuthUser(accessToken: string) {
    let response: Response;
    try {
      response = await fetch(`${this.supabaseUrl}/auth/v1/user`, {
        headers: {
          apikey: this.anonKey,
          Authorization: `Bearer ${accessToken}`,
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      throw new ServiceUnavailableException('Supabase Auth is unavailable');
    }

    if (response.status === 401 || response.status === 403) {
      throw new UnauthorizedException('Invalid or expired access token');
    }
    if (!response.ok) {
      throw new ServiceUnavailableException('Supabase Auth is unavailable');
    }
    return (await response.json()) as SupabaseAuthUser;
  }

  private stringMetadata(value: unknown): string | null {
    return typeof value === 'string' && value.trim() ? value.trim() : null;
  }

  private assertConfigured(): void {
    if (!this.supabaseUrl || !this.anonKey || (!this.jwtSecret && !this.jwks)) {
      throw new InternalServerErrorException(
        'Supabase authentication is not configured',
      );
    }
  }
}
