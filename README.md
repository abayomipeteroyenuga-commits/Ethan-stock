# ETHAN STOCK

**Know Your Stock. Control Your Sales. Grow Your Business.**

ETHAN STOCK is a Nigeria-first retail, inventory, and point-of-sale platform designed for shops, supermarkets, wholesalers, distributors, and multi-branch retailers.

## Product direction

- Multi-tenant business accounts with owner and staff roles.
- Product catalogue, categories, units, barcodes, and pricing.
- Inventory balances backed by an auditable stock movement ledger.
- Sales and POS workflows designed for cash, bank transfer, card, and split payments.
- Purchasing, suppliers, goods receiving, transfers, stock adjustments, and returns.
- Branches and warehouses.
- Reporting, audit trails, notifications, and future forecasting capabilities.
- Offline-capable POS synchronization as a planned milestone.

## Technology

- Next.js App Router, TypeScript, and Tailwind CSS.
- Neon PostgreSQL for application data.
- Neon Managed Auth (Better Auth) for email/password authentication.
- Vercel for web deployment.
- Railway workers for background processing when introduced.

## Local development

1. Install Node.js 20.9 or newer.
2. Install dependencies: `npm install`.
3. Copy `.env.example` to `.env.local` and fill in the required values.
4. Start the development server: `npm run dev`.
5. Visit [http://localhost:3000](http://localhost:3000).

Do not commit `.env.local`, database URLs, private keys, API tokens, or authentication secrets.

## Environment variables

See [`.env.example`](.env.example). The application deliberately fails safely when server-only credentials are missing. Never expose database credentials or auth secrets through a `NEXT_PUBLIC_` variable.

## Architecture and security rules

- Every business-owned record must be scoped by `tenant_id`.
- Use server-side session verification before accessing tenant data.
- Set `app.user_id` only from a verified auth session inside the database transaction.
- Do not allow browsers to connect directly to PostgreSQL.
- Enforce tenant isolation with PostgreSQL row-level security.
- Record inventory and financial changes as immutable ledger events; correct them with reversals.
- Make checkout transactional and offline synchronization idempotent.
- Store monetary values with exact decimal/numeric types or integer minor units; never use floating-point arithmetic for money.

## Delivery stages

1. Business onboarding and account access.
2. Business profile, settings, first branch, and first warehouse.
3. Staff invitation and permission assignment.
4. Product catalogue and inventory.
5. Sales/POS and payment recording.
6. Procurement, suppliers, and receiving.
7. Reports, security hardening, offline POS, and Android.

## Project status

This repository contains the initial application scaffold. Production authentication, SMTP verification, onboarding persistence, tenant authorization, and end-to-end workflows must be completed and tested before launch.
