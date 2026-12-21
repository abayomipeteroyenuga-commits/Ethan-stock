# ETHAN STOCK

**Know Your Stock. Control Your Sales. Grow Your Business.**

Nigeria-first retail, inventory and POS management by ETHAN DIGITALS.

## Stack
- Next.js 16 + TypeScript + Tailwind CSS
- Neon PostgreSQL (dedicated ETHAN STOCK database)
- Neon Managed Better Auth (@neon/auth)
- Vercel production hosting

## Stage 2 implementation
- Email/password registration and sign-in screens
- Neon Managed Auth server proxy and protected routes
- Business workspace onboarding
- Automatic owner membership, user profile, tenant settings, first head-office branch and main warehouse
- Tenant-scoped PostgreSQL access using verified server session identity and transaction-local RLS context

## Local setup
1. Use Node.js 22.
2. Install dependencies with npm install.
3. Copy .env.example to .env.local.
4. Set DATABASE_URL, NEON_AUTH_BASE_URL, and a random NEON_AUTH_COOKIE_SECRET (32+ characters).
5. Start the app with npm run dev.

## Security
- Never expose DATABASE_URL or cookie secrets in browser variables.
- Never trust a user ID from request JSON. The API obtains it from the verified Neon Auth session.
- Database requests run server-side and set app.user_id transaction-locally.
- Tenant access is enforced by PostgreSQL row-level security.
- Inventory and financial events must be corrected by reversals, not deletion.

## Current limitations
- Production email verification remains disabled until custom SMTP is configured and tested.
- Staff invitations, granular permission screens, subscriptions, product catalogue, inventory and POS workflows are subsequent stages.
- Build and end-to-end auth/onboarding tests are required before public launch.
