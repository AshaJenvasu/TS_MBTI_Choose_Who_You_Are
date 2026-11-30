# HANDOFF — CACHE-1 (Epic 3.5): cache compatibility per MBTI type

## Session 2026-11-30

### Status
- CACHE-1 done, **not committed** (the user commits). Base HEAD `2609077`.
- `bun run verify` green: 351 → 375 tests (18 files). Biome + typecheck + lint:deps clean.
- Jitter of TTL: **skipped** (see "Not done").
- Manual smoke against the real Upstash: **not run yet** (the user runs it: `cd server && bun run cache:smoke`).

### What it does
- GET /results/:resultId caches ONLY the result of `findCompatibilityByType`, AFTER the ownership check
  (`server/src/assessment/services/get-result.services.ts`). Hit = 1 app query per request (was 2).
- Key `type-compat:v1:<TYPE>`, `<TYPE>` = `row.mbtiType` from the DB row. Value = JSON of
  `[{ otherType, kind }]`. No ids/tokens/user data (test T6).
- `server/src/cache/`: `cache-port.ts` (CachePort), `cache-aside.ts` (the ONE place for fail-open +
  timeout + Zod validate), `upstash-cache.ts` (adapter), `cache-from-env.ts` (switch),
  `testing/memory-cache.ts` (fakes), `upstash-smoke.ts` (manual smoke).
- Assessment side: `server/src/assessment/services/compatibility-cache.ts` (key version, TTL, schema).
- Injection: `createApp(db, auth?, cache?)` → `createGetResultRoutes(db, auth?, cache?)` →
  `getResult(db, resultId, viewer, cache?, cacheTimeoutMs = CACHE_TIMEOUT_MS)`. Built in `src/dev.ts`
  with `cacheFromEnv()`.
- `@upstash/redis` `^1.41.1` (caret, same as the other deps).

### Why these numbers
- **TTL 24 h** (`COMPAT_CACHE_TTL_SECONDS`): only a safety net if someone forgets to bump the key
  version. Not the invalidation mechanism.
- **Timeout 300 ms** (`CACHE_TIMEOUT_MS`): a guess, not measured. Tune at D-1 after timing
  Upstash ↔ Neon for real. Worst case a request is slower by 2 × timeout (get + set), never fails.

### When the seed of `mbti_type_compatibility` changes
1. Bump `COMPAT_CACHE_KEY_VERSION` in `server/src/assessment/services/compatibility-cache.ts` (`v1` → `v2`).
2. Update the literal `type-compat:v1:` in `server/src/assessment/controllers/get-result-cache.controllers.test.ts`
   (`keyOf`) and in the regex of T6. Those tests then fail until it is changed, which is on purpose.
3. Old keys expire on their own within 24 h (TTL). No manual flush needed.

### Notes for the next session
- Upstash client defaults that matter: `enableAutoPipelining: true` (requests go to `<url>/pipeline`;
  T9 stubs that shape), `automaticDeserialization` explicitly set to `false` by us.
- T4 over HTTP uses the default timeout with a cache that never answers: ~600 ms (get + set).
  Deterministic, not time-asserted.
- Mutation proof: removing the try/catch in `cacheAside` → T3 and T5 (broken JSON) red; restored → green.

### Out of scope (seen, NOT changed)
1. Character is joined by `test_result.matched_character_id` while house/golden pair are joined by
   `test_result.mbti_type`; no DB constraint ties the two together (submit keeps them consistent).
2. `GetResultResponse` is both a TS type (services) and a Zod schema (schema): same name, two things.
3. Upstash client retries network errors by default (backoff). After our timeout fires, those retries
   keep running in the background. Consider `retry: false` or an AbortSignal at D-1.
4. Fail-open swallows cache errors silently: a Redis outage is invisible (no log/metric). If logging is
   added later: never log the error message as is, `UpstashError` echoes the command (key + value).
5. Upstash telemetry headers (SDK/runtime/platform) are on by default (`UPSTASH_DISABLE_TELEMETRY`
   turns them off). No secrets in them.
6. The smoke script lives in `src/cache/`, so it is type-checked and linted (no `scripts/` folder in the repo).

### Follow-up checks (same session)
- `bun run verify` green: 375 → 379 tests.
- Mutation M1 (cacheAside never reads the cache) → T1 and T2 red; restored, diff empty.
- Mutation M2 (no timeout race on get):
  - the original T4 tests went red only via vitest's 5 s `TestTimeoutError`
  - new tests "T4 (fast fail)" race the call against a deadline and go red at 1 s (service) / 2 s (HTTP)
  - restored, diff empty
- New T10: a get that rejects after the timeout leaves no unhandled rejection.
  - It passed before any code change: `Promise.race` subscribes to the get promise, so its late
    rejection is handled.
  - Its positive control proves the listener sees a real unhandled rejection. vitest's own listeners
    are removed only for that window and put back in `finally`.
- Grep: production code in `src/assessment` imports only `cache/cache-port` and `cache/cache-aside`
  (the cache test file also imports `cache/testing/memory-cache`). No Upstash values found in the repo.

### Not done / not confirmed
- TTL jitter skipped: only 16 keys, one DB query each on a miss; stampede risk judged low.
  Revisit only if the expiry spikes show up in measurements.
- Cloudflare Workers not confirmed (D-1):
  - whether `@upstash/redis` must be imported from `@upstash/redis/cloudflare` there
  - whether the awaited set within the timeout behaves the same
  - real latency numbers for the timeout
- Real Upstash never contacted by me (tests stub fetch); the smoke script is for the user to run.
