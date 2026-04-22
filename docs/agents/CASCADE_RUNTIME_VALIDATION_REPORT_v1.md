# CASCADE Runtime Validation Report v1

## Date
2026-04-22

## Environment
- Node version: v24.13.0
- pnpm version: 9.12.0
- DATABASE_URL: redacted (Supabase project xvkrephweqcomlilbrgm)

## Fixes Applied
- `/.env`: replaced placeholder credential format and set a valid Supabase transaction pooler URL using encoded password plus Prisma-safe pooler params (`pgbouncer=true&connection_limit=1`).
- `/packages/config/tsconfig.json`: added `types: ["node"]` and kept extension from root base config.
- `/tsconfig.base.json`: updated workspace path aliases to explicit `src/index.ts` targets for NodeNext resolution.
- `/packages/*/tsconfig.json`, `/services/*/tsconfig.json`, `/workers/*/tsconfig.json`: removed restrictive `rootDir` to prevent TS6059 cross-workspace alias errors during recursive typecheck.
- `/packages/shared-types/src/index.ts`: aligned nullable/JSON payload typing with Prisma-generated shapes.
- `/services/part-resolver/src/server.ts`: normalized Prisma enum values to shared `VerificationState` before `resolveComponent()` call to resolve type mismatch.

## Endpoint Results
| Endpoint | Status | Notes |
|---|---|---|
| GET /health | PASS | Returned `{"status":"ok",...}` |
| GET /components/search?q=esp32 | PASS | Returned 200 with `count: 3` and DB-backed offer slots (e.g. `offer_esp32_digikey_01`). |
| GET /components/:id | PASS | Returned 200 for `cmp_esp32_wroom32_01` with canonical component payload from DB. |
| GET /offers/:componentId | PASS | Returned 200 for `cmp_esp32_wroom32_01` with persisted supplier offers from DB. |
| POST /verify-offer | PASS | Returned 200 for `offer_esp32_digikey_01`; verification completed with `verificationState: VERIFIED_RECENT` and updated confidence score. |
| GET /compatibility/check (compatible) | PASS | Returned `status: Compatible` with all checks passing. |
| GET /compatibility/check (conflict) | PASS | Returned `status: Conflict` with deterministic voltage conflict. |

## Blockers Remaining
- No blocking issues for foundation runtime validation.
- Note: Supabase pooler connections with Prisma required `pgbouncer=true` to avoid prepared statement errors (`26000: prepared statement ... does not exist`).

## Recommendation for Next Phase
1. Keep pooler-safe Prisma connection options in `.env` when using Supabase transaction pooler.
2. Continue with source connector real integrations and verification hardening.
3. If Prisma reports migration drift, run only:
   - `pnpm exec prisma migrate resolve --applied "20260421220227_20250421_wiremx_initial_schema"`
4. Add automated smoke tests for `/components/search`, `/components/:id`, `/offers/:componentId`, and `/verify-offer` against seeded data.
