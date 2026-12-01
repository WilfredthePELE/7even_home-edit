# 7even Homes

React/TypeScript/Vite marketplace and host dashboard, Express API, Supabase PostgreSQL and Storage, and Stripe Checkout. Firebase is not used. Expo and Flutter clients are in `mobile/` and `flutter_apps/`.

## Run locally

Use Node.js 24 LTS and npm. From PowerShell:

```powershell
Set-Location 'C:\Users\HP\7even-homes-inspect'
npm ci
```

Create `.env.local` from `.env.example` **only if you do not already have an environment file**. Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and a random `JWT_SECRET` of at least 32 characters. Keep the service-role key server-only. Set `APP_URL` and `CLIENT_URL` to the application's origin; use HTTPS in deployment. Optional Google OAuth also needs the public `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` and configured Supabase redirect URLs.

```powershell
npm run dev
```

Open `http://localhost:3000`. Host login is `/host/login`; admin login is `/admin/login`. Register real accounts and provision roles through an existing administrator. There are no default production credentials. Do not run the demo seed against an existing database.

## Database setup and deployment

Back up the target database and validate against staging first. For a new database, apply `supabase-schema.sql`; it no longer drops existing tables. For an existing database, compare its schema with the base schema and ensure the required base tables exist. Then apply, in order:

1. `migrations/20260918_booking_integrity.sql`
2. `migrations/20260918_supporting_tables.sql`

Review legacy rows with missing/invalid checkout dates and overlapping active reservations before rollout. The migrations add booking RPCs, reservation serialization, payment confirmation, private-table access controls, and storage bucket definitions. They do not rewrite legacy booking data. Existing custom policies and bucket limits require review against the target project. Application JWT clients must use the API for private reads/writes; direct anonymous access to private tables is revoked.

The connected Supabase project was checked read-only on 18 September 2026: listings, scenes, settings and leads were reachable, but booking integrity columns and `booking_quote` were absent. **These migrations have not been deployed to that project.**

## Payments and prices

Set Stripe test-mode `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`. Configure the webhook URL as `https://YOUR-APP/api/payments/webhook`, with `checkout.session.completed` and `checkout.session.async_payment_succeeded` events. Test a paid session, declined payment, browser cancellation, duplicate event, expired reservation and delayed webhook before enabling live payments.

The existing repository uses **monthly** prices and stays of 1–24 months. The preserved quote is rent plus 5% legal, 5% agency, 10% caution and a ₦150,000 service charge. This is not a nightly booking model. Both checkout and the database calculate/disclose these fees. Availability is checked again transactionally when reserving. Unpaid holds last 35 minutes; starting a new Stripe session requires at least 30 minutes remaining. Old unpaid bookings can be cancelled from My Bookings.

Guests enter card details on Stripe. The server retrieves and verifies the paid session, currency, amount, guest and booking before confirming through an idempotent database function. Redirects alone never mark a booking paid. Bank transfer and automatic refunds are unavailable; paid cancellations require support and provider reconciliation.

## Validation and production build

```powershell
npm run lint
npm test
npm run test:database
npm run build
npm start
```

`npm test` uses isolated provider fixtures and does not charge cards or write to Supabase. `test:database` runs PostgreSQL migrations and reservation checks in an in-memory PGlite instance; it is not a multi-connection concurrency test or a hosted Supabase deployment test. The build creates both frontend entry points and `dist/server.mjs`. `npm start` reads `.env.production` when present; the server also supports the existing local environment files.

Vercel uses `api/index.js`, and local Express mounts the same API. Configure secrets on the hosting provider and public Vite variables before building. Actual hosting deployment was not performed in this repair.

## Native clients

Install dependencies in `mobile/packages/shared`, `mobile/apps/user`, and `mobile/apps/host`, then run `npm run typecheck` in each. Set each app's `expo.extra.apiUrl` to the backend HTTPS origin, without `/api`. Never put service-role or Stripe secret keys in native configuration. Start an Expo app with `npm start` from its directory. Shared package source is consumed by Metro; standalone `dist` generation is not required.

Expo email/password sessions use the same API as the web app. Checkout is the web checkout inside the guarded WebView. Google sign-in inside the native app remains unavailable; use email/password. Device validation is required for camera/gallery permissions, Android back, keyboard, external bank/3DS authentication, return URLs and process restoration.

Flutter requires a separately installed Flutter SDK and Android/iOS build tools. Both shells accept `--dart-define=APP_URL=https://YOUR-APP`. For example, from `flutter_apps/user`:

```powershell
flutter pub get
flutter analyze
flutter run --dart-define=APP_URL=https://YOUR-APP
```

Flutter builds and physical-device tests were not run in this environment. The user shell no longer requires a bundled `.env` file. Host credentials are no longer embedded or injected.

See `ENGINEERING_REPORT.md` for verified results, limitations, and changed modules.

## Browser regression checks

With the production server running on port 3017 and Microsoft Edge installed, run `node tests/browser-check.cjs` and `node tests/browser-flow.cjs`. The latter intercepts API/Stripe requests with isolated fixtures; it does not make a real payment. Set `PLAYWRIGHT_MODULE` if using an external Playwright install, and `BROWSER_CHANNEL` to choose another installed Chromium channel. Screenshots are written under `tests/.artifacts/`.

Android JavaScript bundle validation passed for both Expo applications. Run `npx expo export --platform android --output-dir .validation-export --max-workers 2` from either app directory. This does not produce or certify a signed APK.

## Global readiness review

See [GLOBAL_READINESS_REPORT.md](GLOBAL_READINESS_REPORT.md) for the 10-million-monthly-active-user capacity model, implemented UI and API improvements, validation evidence, and prioritized production gates. The app is not certified for this capacity. Local preview instructions remain in [LOCAL_PREVIEW.md](LOCAL_PREVIEW.md).
