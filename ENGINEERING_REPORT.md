# Engineering repair report — 18 September 2026

Scope: `C:\Users\HP\7even-homes-inspect`. Supabase architecture retained; unused Firebase dependencies removed. No Docker or hosted deployment was introduced.

## Fixed

- Restored the truncated panorama component, missing imports/types, frontend compilation and production server build. Local and deployed API entry points now share the same route implementation.
- Removed fake listing/booking fallbacks and simulated payment success; added truthful loading, empty and failure states. Corrected profile, tour, property and upload response shapes.
- Removed hardcoded authentication fallbacks, added token expiry and current database role checks, and verified OAuth identities with Supabase instead of trusting caller-provided identity fields.
- Added ownership checks to booking reads, property submission, tour mutations, unpublished listing/tour reads and conversation access. Hosts cannot self-publish through property edit payloads.
- Fixed storage MIME/body validation, moved native/private writes behind authenticated server APIs, and added non-destructive database migrations with private-table permissions.
- Made platform settings upsert new keys instead of reporting successful updates of nonexistent rows. Replaced simulated host settings saves with authenticated password changes; removed inaccurate payment/refund support claims.
- Updated compatible dependencies. Root npm audit reached zero reported vulnerabilities. Native Expo/React Native toolchain findings requiring major-version changes remain a separate limitation below.

## Root causes

The repository had diverging local and serverless backends, multiple authentication systems with incompatible identities, SQL/API naming mismatches, incomplete components, duplicated endpoints, and UI mocks masking failed data access. Booking/payment state was trusted from client input instead of provider verification and database transactions.

## WebView fixes

Expo shells now restrict navigation, reject mixed/file access, share the authenticated session only with the configured first-party origin, preserve web storage, handle Android back, and show retry states. Native checkout uses the web payment flow. Native tours now upload through the authenticated API. Metro consumes shared source and resolves app dependencies first.

Flutter host hardcoded credentials and automatic privileged login were removed. Both Flutter shells have trusted-origin checks, loading/error handling, safe areas and back navigation. The user shell permits Stripe navigation. Neither Flutter shell bundles an unused `.env` asset.

These are source-level and browser-tested repairs; Android/iOS device behavior, native camera permission integration and external authentication return flows have not been certified.

## Booking fixes

Strict calendar dates, month-end clamping, half-open date ranges, server pricing, retry keys and expiring holds replace client-trusted booking data. Reservation and host block mutations serialize on the property row; repeated request keys return the original booking. Cancelled/expired retries can recover. Unpaid reservations can be cancelled; paid reservations require a reviewed cancellation/refund.

The existing monthly pricing model was preserved and explicitly labelled. Nightly shortlet pricing is not implemented by these repairs.

## Payment fixes

Stripe Checkout uses the stored server amount. Signed webhooks and authenticated verification both retrieve the provider session and check paid/complete state, currency, amount, guest and booking. The database binds the Stripe session and settles idempotently. Manual “mark paid”, browser redirects, spoofed totals and unsigned callbacks cannot confirm a booking. Missing payment configuration fails closed.

## Integrations verified

- Live Supabase: public listing retrieval and read-only checks of scenes, settings and leads succeeded. Live booking integrity columns and quote RPC were missing; no live database mutation was performed.
- Local PostgreSQL engine: migrations execute and rerun; quotes, date boundaries, overlaps, host blocks, reservation retries, payment idempotency, session binding, RLS and RPC/private-table permissions passed.
- Express/provider fixtures: booking ownership, roles, OAuth spoof rejection, payment configuration failures, tampered amounts, signed duplicate webhooks and provider/database failures passed.
- Browser/provider fixtures: mobile quote, fee total, one reservation submission, Stripe redirect, verified return and paid booking rendering passed.

Live Stripe transactions/webhook delivery, Google OAuth, Supabase Storage upload delivery, DeepSeek responses, email/SMS/push delivery and physical-device behavior were not verified. Presence of a credential is not counted as successful integration testing.

## Tests performed

- `npm run lint` — web/server TypeScript check.
- `npm test` — 20 API/authentication/domain/payment tests.
- `npm run test:database` — real SQL checks in isolated PGlite; no external database.
- `npm run build` — Vite frontend plus bundled Express server. Existing large-chunk warnings remain.
- Headless Edge at 390 × 844 — eight route loads, overflow/error checks and checkout/payment-return fixtures. Screenshots inspected.
- Native TypeScript checks, dependency audits and source review. Exact final native outcomes are recorded in the validation addendum.
- Live Supabase schema/read checks without changing data; git whitespace and zero-length source checks.

## Repository and validation limitations

- No live release has been made. Deploy the tested migrations before using the repaired booking API against the connected project. A hosted database concurrency test is still needed: PGlite does not prove multi-connection locking behavior.
- Expo SDK 53/React Native dependency findings remain where npm requires major framework/toolchain upgrades. Do not treat native binaries as security-cleared releases.
- Password-reset email, custom-account email verification, MFA, native Google OAuth, bank-transfer reconciliation and automatic refunds are not implemented. Password change does not revoke already-issued JWTs; they expire after seven days. Auth throttling is per-process, not distributed.
- Physical-device permission/keyboard/back/3DS tests and Flutter compilation remain unverified. The Flutter shells prevent links outside their allowlist; additional providers need explicit integration and device testing.
- Existing production-data anomalies, schema drift and custom Supabase storage/RLS policies require staging review. Migrations do not silently repair historic financial records.

## Remaining external requirements

- Stripe test credentials, webhook endpoint configuration and payment-provider account support for the selected currency; later live credentials after staging verification.
- Database migration/deployment access and a staging copy for target-environment testing. The local service-role key provides REST access, not database migration access.
- OAuth redirect/provider configuration and any email/SMS/push services needed for future delivery features.
- Flutter/Android/iOS build tools and test devices for native release validation.

## Files modified

Main modules: `api/index.js`; `server.ts`; `server/runtime.js`; `server/booking-api.js`; `server/booking-domain.js`; `server/auth.ts`; `server/db.ts`; host/admin routes; `supabase-schema.sql`; both migrations; checkout/bookings/login/search/profile/settings pages; API clients; panorama/tour components; Expo shared authentication/API/WebView/Metro configuration; Flutter shells; package manifests/locks; tests; `.env.example`; README.

## How to run

See `README.md` for exact environment, database migration, payment and native setup. From the repository root: `npm ci`, configure `.env.local`, apply migrations to staging, then `npm run dev`. Validation: `npm run lint`, `npm test`, `npm run test:database`, `npm run build`. Production server: `npm start`.

## Final validation addendum

| Check | Result |
|---|---|
| Web/server TypeScript | Passed |
| API, authentication, booking and payment tests | 20 passed, 0 failed |
| Isolated PostgreSQL migration/reservation tests | Passed |
| Production frontend and Express build | Passed; large frontend chunk warnings remain |
| Eight mobile browser route loads | Passed; no overflow or uncaught page errors |
| Mobile checkout/payment-return browser fixtures | Passed; final screenshots inspected |
| Expo user, host and shared TypeScript | Passed |
| User Android Metro/Hermes export | Passed, 1,008 modules, 3.21 MB bundle |
| Host Android Metro/Hermes export | Passed, 2,890 modules, 5.35 MB bundle |
| Root dependency audit, including development dependencies | 0 reported vulnerabilities; snapshot in dependency-audit.json |
| Native dependency audits, including build/development tooling | Findings remain: user 58, host 57, shared 17 at the final install/dedupe runs |
| Tracked secret environment files | None; only .env.example is tracked |
| Git whitespace check | Passed |

Android exports are JavaScript/Hermes bundles, not signed APKs or device execution. The native audit findings are not a claim that every flagged package is reachable in the shipped app; they require a separate Expo/React Native/toolchain upgrade and validation. No native release certification is claimed.

Commands for Android export, run in each Expo app directory:

```powershell
npx expo export --platform android --output-dir .validation-export --max-workers 2
```

The final resolver uses the app's React/React Native as singletons. Lockfile deduplication removed the incompatible nested React Native runtime, and query-string is explicitly declared for Expo Router.
