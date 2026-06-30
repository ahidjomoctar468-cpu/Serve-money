# Serve Money

Application web de paiement Orange Money pour le Cameroun (XAF). Permet d'envoyer de l'argent via Orange Money, suivre les transactions et consulter le tableau de bord.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/serve-money run dev` — run the frontend
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Frontend: React + Vite, TanStack Query, wouter, shadcn/ui, Tailwind

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/transactions.ts` — Transaction DB schema
- `artifacts/api-server/src/routes/` — API route handlers (payments, transactions, account)
- `artifacts/api-server/src/lib/orange-money.ts` — Orange Money API client
- `artifacts/serve-money/src/` — React frontend

## Architecture decisions

- Orange Money credentials are optional: app runs in sandbox/simulation mode when `ORANGE_CLIENT_ID`/`ORANGE_CLIENT_SECRET` are absent — no crash.
- Webhook endpoint at `/api/payments/webhook` handles Orange callbacks to update transaction status.
- All amounts stored as `numeric(12,2)` in DB, serialized as JS `number` in API responses.
- Payment IDs prefixed `SANDBOX-` in sandbox mode for easy identification.

## Product

- Dashboard: account summary (total sent, transaction counts by status), recent 5 transactions
- Send Money: form to initiate Orange Money payment (phone, amount, description)
- History: paginated + filtered list of all transactions
- Transaction detail: full info + live status polling for pending transactions
- Settings: Orange API configuration status + setup instructions

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After editing `lib/db/src/schema/`, run `pnpm run typecheck:libs` before running the API server typecheck — otherwise exported members won't be found.
- Orange Money API requires `ORANGE_MERCHANT_KEY` in addition to `ORANGE_CLIENT_ID`/`ORANGE_CLIENT_SECRET`.
- Always run codegen after changing `lib/api-spec/openapi.yaml`.

## Required Environment Variables (Orange Money Live)

- `ORANGE_CLIENT_ID` — From Orange Developer dashboard
- `ORANGE_CLIENT_SECRET` — From Orange Developer dashboard  
- `ORANGE_MERCHANT_KEY` — Merchant key from Orange Money
- `APP_BASE_URL` — Your app's public URL (for webhook callbacks)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
