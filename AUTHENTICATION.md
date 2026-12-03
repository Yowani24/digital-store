# Authentication setup

Authentication uses Supabase Auth for email/password and Google identity,
Next.js App Router for the cookie session, and NestJS for API authorization.
The installed versions are Next.js 16.4.6, `@supabase/ssr` 0.12.7,
`@supabase/supabase-js` 2.120.0, NestJS 12.0.1, Prisma 7.10.1, and `jose`
6.2.19, plus `@nestjs/throttler` 6.8.0.

## Architecture

- The browser sends credentials to Next.js route handlers. Supabase manages
  password storage, confirmation, recovery, OAuth, and refresh.
- Next.js stores the Supabase session in `httpOnly`, `sameSite=lax` cookies;
  cookies are `secure` in production. The access token is not returned to
  browser JavaScript.
- `src/proxy.ts` refreshes and verifies the session for `/account`, `/seller`,
  and `/admin`, redirecting unauthenticated visitors to `/login?next=...`.
  The redirect target is restricted to a local path.
- The Next.js `/api/backend/*` proxy forwards the bearer token server-side.
  Nest verifies the JWT signature, expiration, issuer, and audience, then
  checks the user with Supabase Auth before idempotently syncing the local
  `User` profile by `authId`.
- `GET /api/v1/me` returns the local profile. Application roles are read from
  the local database, never trusted from user-editable metadata or JWT claims.
- The existing internal user ID and marketplace relations are preserved.
  `authId` is a unique UUID linking the profile to Supabase `auth.users`.
  Verified first sign-in can link a legacy profile with the same normalized
  email; unverified email addresses are rejected.
- No Supabase service-role key is used for authentication. The existing
  product-image Storage integration still uses its server-only service key.

The Supabase Google provider automatically links identities when Supabase can
verify that the provider controls the matching email. Configure Google as a
trusted provider and require verified provider email; the API additionally
requires `email_confirmed_at` from Supabase before creating or linking a local
profile. If an identity is not verified, it must not be linked to an existing
account.

## Environment

Copy each example to the runtime environment:

- API: `backend/digital-store-api/.env.example`
- Frontend: `frontend/digital-store-frontend/.env.example`

Required Supabase values:

- Frontend: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `NEXT_PUBLIC_SITE_URL`, and server-only `BACKEND_API_URL`.
- API: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_JWKS_URL` (recommended)
  or `SUPABASE_JWT_SECRET`, `DATABASE_URL`, `DIRECT_URL`, and `CORS_ORIGINS`.
- Keep `SUPABASE_SERVICE_ROLE_KEY` only in the API environment; authentication
  does not need it. Never add it to a `NEXT_PUBLIC_*` variable.

Restrict `CORS_ORIGINS` to the frontend origins for local, staging, and
production. In production, set `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS
site origin and `BACKEND_API_URL` to the private or public HTTPS API origin.

## Supabase and Google setup

1. In Supabase Authentication settings, enable Email, require email
   confirmation, and configure password policies. Set the confirmation-email
   send limit to at most 3 per hour and verify the current Supabase Auth limits
   for password sign-in, recovery, and confirmation resend in the project
   dashboard before launch. The app intentionally returns generic responses
   for login/recovery/resend to avoid disclosing whether an email exists.
2. In Google Cloud Console, configure the OAuth consent screen and create a
   Web OAuth client. Add the Supabase callback
   `https://<project-ref>.supabase.co/auth/v1/callback` as an authorized
   redirect URI.
3. Enable Google under Supabase Authentication → Providers and enter that
   OAuth Client ID and Secret. Keep the provider's verified-email behavior
   enabled.
4. Add the following site redirect URLs to Supabase Authentication → URL
   Configuration: `http://localhost:3000/auth/callback`,
   `https://<staging-site>/auth/callback`, and
   `https://<production-site>/auth/callback`. Use the same callback path in
   the app's `NEXT_PUBLIC_SITE_URL`.
5. Customize confirmation and recovery email templates. Configure a
   production SMTP provider and verify its sender domain and delivery before
   enabling production signup.
6. In Supabase Authentication rate-limit settings, verify/configure the email
   send limits; in particular, confirmation resend must not exceed 3 per hour.

## Database and authorization

Review the pending migrations before deploying, then apply them from the API
package with `yarn prisma migrate deploy`. This migration does not modify
Supabase's `auth` schema. The profile migration normalizes existing email
addresses; resolve any pre-existing duplicate addresses with a reviewed data
cleanup before applying it. Legacy profiles are linked on first verified
sign-in.

New users receive role `USUARIO`. Grant `ADMIN` only through a trusted
operator/database procedure, for example:

```sql
UPDATE "User" SET "role" = 'ADMIN' WHERE "email" = 'admin@example.com';
```

Never permit users to set their own role. Protected Nest routes require a
valid Supabase access token; admin routes additionally require the local
`ADMIN` role. Public catalog and store routes, and the Stripe webhook, are
explicitly marked public. Stripe webhook signature verification remains
required.

Nest's throttler uses the verified local user ID as its tracker for
authenticated API traffic. Order creation is limited to 10/minute, checkout
creation to 5/minute, and review creation to 10/minute; other authenticated
routes use a 300/minute ceiling. Public catalog and webhook routes skip this
per-user limiter. The default throttler storage is in-memory and per API
instance; use shared storage if deploying multiple Nest replicas. Supabase
Auth separately enforces provider limits for login and email delivery; verify
those limits in the Supabase dashboard when deploying or changing plans.

## Routes and checks

Frontend pages: `/login`, `/cadastro`, `/esqueci-senha`, `/redefinir-senha`,
`/confirmar-email`, and `/auth/callback`. The Google OAuth flow uses PKCE.
Authenticated backend requests go through the Next.js server proxy; clients
must not call protected API routes with a token stored in browser code.

From `backend/digital-store-api`, run `yarn build`, `yarn lint`, and
`yarn test --runInBand`. From `frontend/digital-store-frontend`, run
`yarn build` and `yarn lint`. Google provider approval and actual email
delivery require Supabase/Google configuration and cannot be verified by
unit tests alone.
