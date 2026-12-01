# 7even Homes: global readiness review

Reviewed 18–19 September 2026. Capacity target confirmed by owner: **10 million monthly active users (MAU)**. Local-only preview remains the deployment boundary. Supabase is retained; Firebase is not introduced.

## Assessment

The application has improved user and host experiences and a stronger foundation for bounded reads, authorization, booking integrity, and production delivery. It is **not yet verified or operationally ready for 10 million MAU**. That requires measured staging capacity, deployed database changes, payment configuration, operational infrastructure, international product decisions, and recovery exercises. Local fixture tests cannot establish production capacity.

The review covered web entry points and route delivery, marketplace/search, account and host overview, API authentication and catalog reads, database schema and aggregation, booking/payment dependencies, caching, rate limiting, observability, and deployment configuration. It is not an independent penetration test, whole-site accessibility certification, or a real-device camera certification.

## Implemented in this pass

| Area | Problem found | Change |
|---|---|---|
| Host overview | UI expected different metric keys from API; invented growth percentages | Uses actual API fields, removes fabricated growth, labels gross paid booking totals including fees, adds visible failure/retry state |
| Brand and hierarchy | Host green theme diverged from orange marketplace | Orange accents, warm neutrals, consistent cards, readable headings, preserved navigation and page structure |
| Marketplace cards | Nested interactive controls, unclear saves and ratings | Separate accessible save button, device-local save disclosure, real review state, image fallback and reserved aspect ratio |
| Search | Browser filtered a downloaded list | Server-side validated filters, stable cursor pagination, maximum 48 records, default 24, explicit public fields, abort/debounce stale requests |
| Search UX | Loading, no results, and failures were unclear | Distinct states, retry, reset, load more, accessible names, larger controls and lazy map |
| Account | Fabricated counters and weak failure feedback | Useful navigation instead of fake activity counts, correct booking states, profile labels and visible request errors |
| Mobile/accessibility | Host disabled zoom; low-contrast small orange text | Enabled zoom, accessible orange action/text shade while retaining brand token, keyboard focus, reduced-motion styles, native map dialog |
| Delivery | Every route shipped initially; artificial splash delay | Route-based lazy loading with error boundary; removed forced splash wait; immutable hashed assets |
| Host reads | Dashboard downloaded entire portfolio | Overview requests three properties; prepared database aggregate RPC instead of downloading 2,000 bookings |
| Request protection | Unbounded process-local throttle state; no shared limiter option | Bounded local fallback, optional atomic Redis limiter with fail-closed outage behavior, explicit trusted-proxy setting |
| Diagnostics | Missing consistent request identity and cache policy | Request IDs, optional structured timing logs without bodies/tokens, private API no-store, short public catalog edge-cache policy |

New modules: `server/catalog.js` and `server/http-policy.js`. Database change: `migrations/20260919_scale_foundations.sql`. Browser regression: `tests/ui-scale.cjs`. SQL validation: `tests/scale-database.mjs`. Isolated HTTP benchmark: `tests/catalog-load.mjs`.

## Capacity model — assumptions, not measurements

MAU does not determine concurrency. Replace these assumptions with product analytics before purchasing capacity.

| Planning input | Assumption/result |
|---|---:|
| MAU | 10,000,000 |
| Daily active users (20% of MAU) | 2,000,000 |
| Sessions per daily user | 2 |
| Dynamic requests per session | 15 |
| Dynamic requests per day | 60,000,000 |
| Average dynamic requests/second | 694 |
| Peak multiplier | 8× |
| Peak dynamic requests/second | 5,556 |
| Average session duration | 8 minutes |
| Average simultaneous sessions | 22,222 |
| Illustrative peak simultaneous sessions | 177,778 |
| Public cacheable share / edge hit rate | 70% / 95% |
| Illustrative origin peak after that cache | 1,861 requests/second |

Images, panorama downloads, analytics, chat, authentication, retries and bots need separate budgets. These numbers do not imply 177,778 simultaneous database connections. Browsers call stateless APIs; PostgREST manages its database connection pool. Write volumes, property count, per-host portfolio size and geographic demand remain unknown. Storage capacity and egress may dominate cost.

## Recommended production structure

Keep a modular monolith until measured constraints justify splitting services. Preserve separate catalog, identity, reservations/payments, host operations and media modules, explicit input validation and authorization boundaries. Avoid adding distributed transactions through premature microservices.

```mermaid
flowchart LR
  U[Users in multiple regions] --> E[CDN and WAF]
  E --> S[Versioned static assets and media]
  E --> A[Stateless API replicas]
  A --> R[Shared rate limiter]
  A --> P[Supabase PostgREST / PostgreSQL primary]
  P --> O[Transactional outbox]
  O --> W[Retryable background workers]
  W --> M[Media processing and notifications]
  A --> T[Metrics, traces and error reporting]
```

This diagram is a target architecture; CDN, WAF, shared Redis, outbox workers and production observability have **not** been provisioned by this change. Use one authoritative booking write region initially. Serve static assets worldwide; consider read replicas only for suitable lag-tolerant reads. Availability, quotes and payment transitions must use authoritative consistent data. Do not cache personalized API responses publicly.

## Prioritized outstanding work

| Priority | Finding / consequence | Required gate |
|---|---|---|
| P0 | Live quote/booking RPC migrations are not deployed; live quote previously returned 503 | Apply existing booking-integrity/payment migrations in staging, then controlled production rollout; verify concurrent competing reservations |
| P0 | Stripe credentials/webhook configuration absent | Configure test mode, run successful/failed/expired/retried checkout and signed webhook flows, reconcile amounts and statuses before live payments |
| P0 | No production capacity or recovery evidence | Owned staging dataset, multi-generator workload, failover and restore exercises; never run this load against live Supabase without an approved test window |
| P1 | New scale migration prepared but not deployed | Apply after schema review; measure EXPLAIN ANALYZE plans and write overhead; use separate CONCURRENTLY index deployments for large live tables |
| P1 | Legacy host aggregate fallback remains until RPC exists | Deploy RPC and verify actual totals; fallback can still truncate monthly history after the old row ceiling |
| P1 | Other host/admin lists and message paths still need pagination/query analysis | Add explicit bounded pagination to each consumer with visible next-page UX; eliminate N+1 queries and collect query latency/row counts |
| P1 | Local limiter does not coordinate replicas | Set RATE_LIMIT_REDIS_URL/TOKEN for shared HTTPS Redis; configure TRUST_PROXY_HOPS to actual trusted topology; exercise outage policy and NAT-user fairness |
| P1 | Search edge cache directives alone do not create a CDN | Configure query-aware cache keys, no authenticated/private caching, origin protection and short TTL/invalidation on moderation changes |
| P1 | Notification/media work lacks durable queue/outbox infrastructure | Persist outbox in same transaction; retry workers with idempotency keys, backoff, dead-letter review and queue-age alerts |
| P1 | Custom JWTs are stored in localStorage | Plan secure HttpOnly cookie sessions with CSRF protection, revocation/rotation, verified email, password recovery and privileged-role MFA; test account/role changes |
| P1 | Service-role backend has broad database capability | Continue ownership checks at every route; narrow RPC grants, prevent direct privileged client access, verify RLS/storage policies and audit admin actions |
| P1 | NGN/monthly pricing and local neighborhood taxonomy | Model currency and rate period explicitly, use integer minor units with correct currency exponent, immutable booking-price snapshots, property IANA timezone and country-aware addresses |
| P1 | Short-term/long-term search parameter is not a complete rate-period model | Implement explicit stay type and nightly/monthly quote semantics before claiming both markets fully supported |
| P1 | No proven SLO/on-call/restore process | Add error reporting, traces, dashboards, alerts, ownership, runbooks, point-in-time recovery and regular restore drills |
| P2 | Remote fonts and original media can slow low-bandwidth devices | Self-host licensed fonts, responsive resized images, modern formats, CDN transformations, upload limits and panorama memory budgets |
| P2 | Accessibility audit covers selected screens/states | Extend to login, forms, booking, payments, messages and admin; keyboard/screen-reader/manual zoom and real iOS/Android testing |
| P2 | Global localization not implemented | Translation catalog, Intl locale formatting, RTL verification, local payment availability and support workflows before each country rollout |

Global expansion also needs country-specific privacy, consumer, tax and payment requirements assessed with qualified advisers; no legal compliance certification is implied.

## Test and rollout gates

1. Keep staging isolated with synthetic accounts, representative catalog size and realistic booking distribution. Never copy sensitive production records into test fixtures.
2. Apply migrations twice in staging to verify rerun safety; examine locks, index size and query plans. Maintain backward-compatible API rollout and rollback instructions. A schema rollback must not destroy bookings.
3. Run unit/integration, SQL, browser and accessibility suites. Exercise unauthorized access, ownership boundaries, malformed requests, duplicate webhooks, overlapping booking races and payment reconciliation.
4. Run staged load steps: 250, 1,000, then approximately 2,000 origin requests/second under the stated model. Test cold-cache public peaks separately (approximately 5,600 requests/second), not just cached hits. Keep realistic browse/auth/read/write proportions and bursty arrivals.
5. Sustain each step for 30 minutes, run a multi-hour soak at the accepted target, then inject database slowdown, Redis failure, worker failure and instance loss. Stop on integrity failures or saturation; record latency distributions and errors by endpoint, CPU, memory, pool wait, lock wait, I/O and queue age. Set load-generator capacity above intended load.
6. Proposed acceptance targets: public browse API p95 <300 ms at the edge, private API p95 <500 ms, application error rate <0.1%, no oversold reservations, no duplicate charges, and stable queues. Ratify these targets against geography and cost; they are not achieved claims.
7. Collect real-user Core Web Vitals at the 75th percentile: LCP ≤2.5 s, INP ≤200 ms, CLS ≤0.1. Include low-end phones and constrained networks. Synthetic desktop success is insufficient.
8. Roll out by cohort with feature flags and automated rollback triggers. Require restore evidence, secrets rotation, monitoring and operational ownership before broad launch.

## Validation evidence

- TypeScript check and production compilation passed. Routes are split into on-demand files; the largest emitted JavaScript chunk is approximately 347 kB (105 kB gzip). This is a bundle measurement, not a real-user page-speed result.
- Existing booking-integrity SQL suite passed: quotes, overlap constraints, idempotency, payment/session binding, turnover and access controls.
- Production camera browser regression passed using a simulated MediaStream, including capture/stitching, save retry, permission denial and stream cleanup.
- Local production user/host/admin HTML entry points and live Supabase public catalog returned HTTP 200.
- 31 automated API/auth/booking/payment/scan/catalog/rate-limit tests passed, including preservation of PostgreSQL microseconds in pagination.
- Isolated PostgreSQL: scale migration applies twice; six public catalog indexes created; 2,501 bookings produce correct complete totals; anonymous aggregate execution rejected.
- Isolated HTTP catalog fixture: 500 requests, concurrency 20, 4.56 seconds; p50 153.99 ms, p95 293.59 ms, p99 618.67 ms on this Windows workstation during other builds. This excludes database/CDN/auth/payment processing and is **not a capacity certification** or useful production benchmark.
- Browser scenarios use isolated fixtures for authenticated screens; no production accounts or payment writes are created. Screenshots are under `tests/.artifacts` and final axe results are in `tests/.artifacts/accessibility.json`.
- Physical camera sensors, deployed database state, live payment lifecycle, internet-scale traffic and country-specific operations remain outside verified local evidence.

## Operational configuration

Keep secrets server-side and out of Git. `RATE_LIMIT_REDIS_URL` and `RATE_LIMIT_REDIS_TOKEN` enable the shared limiter; without them only the bounded single-process fallback runs. `TRUST_PROXY_HOPS` must reflect verified infrastructure, never an arbitrary broad trust setting. `LOG_REQUESTS=1` enables structured route timing with request IDs. Set `HOST=127.0.0.1` for this local preview. Public exposure remains disabled at the owner's request.

## Primary references

- [Supabase production checklist](https://supabase.com/docs/guides/deployment/going-into-prod)
- [Supabase connection pooling and limits](https://supabase.com/docs/guides/database/connecting-to-postgres/pooling-and-limits)
- [Supabase performance guidance](https://supabase.com/docs/guides/platform/performance)
- [Express production performance](https://expressjs.com/en/advanced/best-practice-performance/) and [security](https://expressjs.com/en/advanced/best-practice-security/)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [Core Web Vitals](https://web.dev/articles/vitals)
- [Upstash Redis REST](https://upstash.com/docs/redis/features/restapi)

## Final handoff verification — 19 September 2026

The final production-browser run passed all six selected WCAG 2/2.1/2.2 AA automated audits with zero reported violations: search desktop, expanded search filters, search mobile, host desktop, host mobile, and account mobile. Functional checks passed pagination, search/reset, persistent device saves, map dismissal by keyboard, truthful host metrics, error/retry recovery, responsive overflow, and absence of uncaught browser errors. Automated audits do not replace manual screen-reader testing or whole-site certification.

The final production build and 31 unit/integration tests passed. Both isolated SQL suites passed. The production camera simulation passed. Preview remains local at http://localhost:3019 with host and admin sign-in at /host/login and /admin/login. No production database migrations or payment credentials were applied.

Repeat browser validation with the local server running: `npm run test:ui`. For camera regression, set `TEST_BASE_URL=http://localhost:3019` before running `npm run test:camera`. Run the scale SQL check with `node tests/scale-database.mjs`.
