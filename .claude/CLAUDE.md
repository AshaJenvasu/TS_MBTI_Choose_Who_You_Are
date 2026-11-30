## 🧠 AI Context Header

PROJECT: TS_MBTI_Choose_Who_You_Are!
WEIGHT: 🔴 Core
BOUNDED CONTEXTS:

- Assessment (🔴 Core) — ทำ test, แมตช์ตัวละคร, ดูผล+ประวัติ
- Identity (🟡 Supporting) — สมัคร/login, claim ผล guest เข้าบัญชี
- Sharing (🟡 Supporting) — share link + compare compatibility
  UBIQUITOUS LANGUAGE:
- TestResult = ผลการทำ test 1 ครั้ง (ผูกกับ user หรือ guest_token)
- Character = ข้อมูลภาพ/ชื่อตัวละคร (16 ตัว, 1 ต่อ MBTI type)
- MbtiTypeInfo = ความหมาย/ของแต่ละ type (แยกจาก Character)
- Claim = การผูกผล guest เข้ากับบัญชีที่สมัคร/login
- ShareLink = ลิงก์สาธารณะสำหรับแชร์ผล
  LATEST EVENT FLOW: User → ClaimResult (POST /results/:resultId/claim, requireAuth, X-Guest-Token) → SessionValidated → atomic UPDATE (user_id = me, guest_token = NULL WHERE user_id IS NULL AND guest_token = token) → ResultClaimed (200 short item; then in GET /results) | already mine → 200 same result (idempotent) | someone else's / wrong token / no such id → NotFound (404) | no session → Unauthorized (401)
  CURRENT FEATURE: Epic 3 ปิดแล้ว — C1 (History: pagination ของ GET /results + index), H3 (แยก test DB `mbti_test` + guard), H4 (รวม error body 4xx ด้วย errorBody + hook ร่วม), H5 (Biome format + lint + `bun run verify`) commit ครบทั้งหมด · ถัดไป (ยังไม่ตัดสินใจลำดับ): Epic 3.5 CACHE-1 (ticket ยังไม่เขียน), 3.6 CI-1, แล้ว Epic 4 Sharing (backend)

## Working style

- ทำเฉพาะสิ่งที่ถูกขอเท่านั้น ห้าม refactor/เพิ่มฟีเจอร์เกินขอบเขตโดยไม่ถามก่อน
- ถ้างานมีหลายขั้นตอน ให้สรุป plan สั้นๆ ก่อนเริ่มลงมือ แล้วรอ confirm
- ถ้าไม่แน่ใจ scope ให้ถามก่อน อย่าเดาเอง

## Session Management

- ก่อนจบ session ทุกครั้ง ต้องอัปเดต `HANDOFF.md` ของ feature ที่กำลังทำอยู่ (เก็บที่ `.scratch/<feature>/HANDOFF.md`) ให้ตรงกับสถานะล่าสุด (ticket ไหนเสร็จ/ค้าง, ขั้นต่อไปคืออะไร)
- ห้ามเขียนทับหรือลบ section ของ "วันอื่น/session อื่นที่ปิดไปแล้ว" ใน HANDOFF.md — ให้เพิ่ม section ใหม่ต่อท้ายเสมอ (กันเสียประวัติ)
- การแก้ข้อความภายใน section ของ "วันเดียวกัน/session เดียวกันที่ยังเปิดอยู่" ไม่ถือเป็นการ overwrite ประวัติ — แก้ได้ตามปกติเพื่อให้ข้อมูลล่าสุดถูกต้อง

## Auth endpoints (Better Auth)

- `/api/auth/*` (sign-in/social, callback/google, sign-out, get-session) เป็นของ Better Auth เอง mount ใน `server/src/app.ts` — ไม่ผ่าน `@hono/zod-openapi` และไม่อยู่ใน `/doc` (OpenAPI)
- ห้ามสร้าง OpenAPI entry ปลอมให้ route เหล่านี้ — ดู spec ที่ Better Auth docs: https://www.better-auth.com/docs/concepts/api

## Tests (database)

- รัน: `cd server && bun run test` (ต้องเปิด Postgres ก่อน: `bun run db:up`) ไม่ต้อง migrate/seed ฐาน test เอง
- test ใช้ฐานแยกชื่อ `mbti_test` ใน Postgres container เดียวกับ dev: `src/db/testing/global-setup.ts` สร้างฐาน (ถ้ายังไม่มี) → migrate ทุกไฟล์ใน `server/drizzle` → seed ข้อมูลอ้างอิง ทุกครั้งที่รัน (idempotent)
- `TEST_DATABASE_URL` (ไม่บังคับ): ชี้ฐาน test อื่น ชื่อฐานต้องเป็น `[a-z0-9_]` และลงท้าย `_test` และต้องไม่ใช่ฐานเดียวกับ `DATABASE_URL` ไม่งั้น `vitest.config.ts` จะล้มทันทีก่อนต่อฐาน ถ้าไม่ตั้งจะใช้ `mbti_test` บน server ของ `DEFAULT_DATABASE_URL`
- **กฎ: test ห้ามใช้ `DATABASE_URL`** (Bun โหลดจาก `server/.env` ให้เองอยู่แล้ว และวันหน้าจะชี้ฐานจริงตอน deploy)
  - ไฟล์ test อ่าน URL ด้วย `testDatabaseUrl()` (`src/db/testing/test-db-url.ts`) เท่านั้น
  - ล้างข้อมูลด้วย `clearTestData(pool)` (`src/db/testing/test-database.ts`) ซึ่งถาม `current_database()` ก่อนลบทุกครั้ง
  - `vitest.config.ts` ตั้ง `test.env.DATABASE_URL` เป็นฐาน test ให้โค้ดที่ยังอ่าน `DATABASE_URL` ข้างใน test ด้วย
- ห้ามตั้ง `TEST_DATABASE_URL` บนระบบ deploy และห้ามรัน test ใน pipeline ที่ต่อฐานจริง

## Cache (Upstash Redis, CACHE-1)

- env (ไม่บังคับ): `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`
  - ตั้งครบทั้งคู่ = เปิดแคช
  - ไม่ตั้งทั้งคู่ = ปิดแคช (อ่าน DB ตามเดิม)
  - ตั้งตัวเดียว = ปิดแคช + เตือนครั้งเดียวตอนสตาร์ท (บอกแค่ชื่อตัวที่ขาด)
  - อ่านที่ `cacheFromEnv()` (`server/src/cache/cache-from-env.ts`) ครั้งเดียวใน `src/dev.ts`
- แคชเฉพาะ compatibility ต่อ type ของ GET /results/:resultId (key `type-compat:v1:<TYPE>`, TTL 24 ชม.) หลัง ownership check เท่านั้น
- **กฎ: แก้ seed ของ `mbti_type_compatibility` เมื่อไหร่ ต้องเพิ่มเวอร์ชัน key** (`COMPAT_CACHE_KEY_VERSION` ใน `server/src/assessment/services/compatibility-cache.ts`, v1 → v2) TTL เป็นแค่เซฟตี้เน็ต
- Assessment ใช้แคชผ่าน `CachePort` + `cacheAside` (`server/src/cache/`) เท่านั้น ห้าม import adapter ของ Upstash ตรง fail-open/timeout/validate อยู่ใน `cacheAside` จุดเดียว
- test ห้ามต่อ Upstash จริง: ใช้ fake ใน `server/src/cache/testing/memory-cache.ts` smoke กับของจริงรันมือ: `cd server && bun run cache:smoke` (พิมพ์แค่ OK/FAIL)

## Dependency rules (lint:deps)

- warning `missing-tsc-transpiler` ของ `bun run lint:deps` รู้แล้วและปลอดภัย: `tsPreCompilationDeps: true` ต้องใช้ tsc แต่ typescript 7.0 อยู่นอกช่วงที่ depcruise รองรับ ตัวที่แยก import จริงคือ swc (ตรวจแล้วว่าเห็นครบ รวม `import type`)
- ห้ามเอา `tsPreCompilationDeps` ออกเพื่อกำจัด warning: ตอนนี้ swc นับ `import type` เองจึงไม่ต่าง แต่ถ้า depcruise ใช้ tsc ได้ (TS 7.1) การปิดจะทำให้ `import type` หายจากการตรวจ ถ้า TS 7.1 ออกและ depcruise เปลี่ยนไปใช้ tsc ให้รัน canary ใน `server/src/dependency-rules.test.ts` ยืนยันว่ายังจับ `import type` ได้ก่อนปรับ option ใดๆ
- หลักฐาน: `.scratch/dependency-rules/HANDOFF.md` (session 2026-11-27) และ canary `server/src/dependency-rules.test.ts` ทบทวนเมื่อ typescript 7.1 ตัวจริงออก

## Lint & format (Biome)

- **Definition of Done ของ backend**: `cd server && bun run verify` ต้องเขียว (check → typecheck → lint:deps → test หยุดทันทีที่ขั้นใดล้ม) แก้ format ด้วย `bun run check:fix`
- `noExplicitAny` และ `noNonNullAssertion` เป็น error ใน production ปิดใน `**/*.test.ts` ถ้าจะใช้ `biome-ignore` ต้องมีเหตุผลที่ตรวจสอบได้อยู่ในคอมเมนต์บรรทัดเดียวกัน
- `noFloatingPromises` (nursery) จับการลืม `await` ของ async function ได้ รวมข้ามไฟล์ (พิสูจน์แล้ว) แต่**ไม่จับ** query builder ของ Drizzle และ class ที่เป็น thenable
  - กติกา: เรียก Drizzle builder เฉพาะใน repository function และ `await` ตรงจุดที่สร้างเสมอ
  - ห้ามปิดกฎนี้: ถ้าลืม `await claimGuestResult` ใน transaction ไม่มี test ไหนจับได้ มีแค่ Biome
- `void promise` ผ่านกฎได้ (ยังไม่ห้าม)
- ESLint: ยังไม่ใช้ เพราะ typescript-eslint ไม่รองรับ TS 7.0.2 ให้ประเมินใหม่เมื่อ TS 7.1 stable และ typescript-eslint รองรับ (trigger เดียวกับหมายเหตุ depcruise)
- หลักฐาน: `.scratch/tooling-biome/HANDOFF.md`
