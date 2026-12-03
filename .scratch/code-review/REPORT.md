# Code review: backend (`server/`)

## ข้อ 0: Baseline (2026-12-03, HEAD `6287ac2`)

| ขั้น | ผล |
|---|---|
| `bun run check` | ผ่าน (103 ไฟล์) |
| `bun run typecheck` | ผ่าน |
| `bun run lint:deps` | ผ่าน (122 modules) มี warning `missing-tsc-transpiler` ที่รู้อยู่แล้ว |
| `bun run db:up` | ผ่าน (รอบแรกล้มเพราะ Docker daemon ไม่ได้เปิด) |
| `bun run test` | ผ่าน 31 ไฟล์ 518 เทส |
| `bun run verify` (รวมทั้งหมด) | **ผ่าน** (exit 0) |
| `bun audit` | 1 moderate |

หมายเหตุ: vitest เตือนว่า `vitest.config.ts` และ `src/db/testing/test-database.ts` import โดยไม่ใส่นามสกุลไฟล์ ซึ่ง `configLoader: 'native'` ที่จะเป็นค่าเริ่มต้นใน major ถัดไปไม่รองรับ ตอนนี้ยังไม่กระทบ

### B-1 (Low, ยืนยันแล้วจาก `bun audit` และ `bun.lock`): esbuild 0.18.20 มีช่องโหว่
- ที่มา: `drizzle-kit` > `@esbuild-kit/esm-loader` > `@esbuild-kit/core-utils` > `esbuild@~0.18.20`
- advisory: https://github.com/advisories/GHSA-67mh-4wv8-2f99 (เว็บใดก็ได้ส่ง request ถึง dev server ของ esbuild และอ่าน response ได้)
- ผลกระทบ (วิเคราะห์ ยังไม่ได้ทดสอบ): ต่ำ เพราะเป็น devDependency และโปรเจกต์ไม่ได้เปิด dev server ของ esbuild
- แนวทาง: รอ `drizzle-kit` เลิกใช้ `@esbuild-kit` ไม่ควรใช้ `bun audit fix --latest` โดยไม่ตรวจผล

## ข้อ 1: แกนระบบและ config (2026-12-03)

ไฟล์ที่ตรวจ: `app.ts`, `dev.ts`, `errors.ts`, `db/client.ts`, `db/generate-erd.ts`, `cache/*`, `compatibility-cache.ts`, `package.json`, `.env.example`, `.gitignore`, `docker-compose.yml`, `drizzle.config.ts`, `tsconfig.json`, `biome.json`, `vitest.config.ts`, `.dependency-cruiser.cjs`

ไม่พบ Critical หรือ High

### 1-1 (Medium, กลไกยืนยันแล้ว): secret ลง log เมื่อ query ล้ม
- `server/src/errors.ts:53` เรียก `console.error(err)` กับ `DrizzleQueryError` ซึ่งพิมพ์ทั้ง SQL และค่า `params`
- ยืนยันแล้ว: query ที่ล้มโดยส่ง `FAKE-SECRET-TOKEN-123` เป็นพารามิเตอร์ พิมพ์ค่านั้นออกมาใน log
- เหตุการณ์ (วิเคราะห์ ยังไม่ได้ทดสอบราย endpoint): DB สะดุดระหว่าง claim, submit หรือเปิดลิงก์แชร์ ทำให้ `guest_token` / `share_token` หรือ session token อยู่ใน log คนที่อ่าน log ได้นำไปใช้แทนเจ้าของได้
- แนวทาง: log เฉพาะชื่อ error, ข้อความและ `code` ของ `err.cause` ตัด `query` / `params` ออก

### 1-2 (Medium, ยืนยันแล้วว่า bind ทุก interface): Postgres dev เปิดออก network ด้วยรหัส `mbti`/`mbti`
- `server/docker-compose.yml:12` `"5433:5432"` ได้ผล `0.0.0.0:5433` และ `[::]:5433`
- เหตุการณ์ (วิเคราะห์ ยังไม่ได้ลองต่อจากเครื่องอื่น และขึ้นกับ firewall): คนใน Wi-Fi เดียวกันต่อเข้าฐาน dev ได้ ซึ่งอาจมีอีเมลและ session จากการลอง login ด้วย Google
- แนวทาง: `"127.0.0.1:5433:5432"`

### 1-3 (Low, วิเคราะห์): dev server น่าจะเปิดออก network
- `server/src/dev.ts:28` export `{ port, fetch }` โดยไม่กำหนด `hostname` ค่าเริ่มต้นของ Bun คือ `0.0.0.0` จึงรวมหน้า auth test, `/scalar`, `/doc`
- แนวทาง: ใส่ `hostname: "127.0.0.1"`

### 1-4 (Low): `pg.Pool` ไม่มี timeout และไม่มี error listener
- `server/src/db/client.ts:9`
- ไม่มี `connectionTimeoutMillis` / `statement_timeout`: ถ้า DB ค้าง request จะรอไม่จำกัด (วิเคราะห์)
- ไม่มี `pool.on("error")`: ตัด connection ที่ idle แล้ว Node 22 ล้มด้วย `Unhandled 'error' event` แต่ Bun 1.4.2 (runtime ของ dev) ไม่ล้ม (ยืนยันแล้วด้วยสคริปต์)
- แนวทาง: ใส่ทั้งสองอย่าง ถ้า deploy บน Workers จะเปลี่ยน driver ตามแผนเดิม ให้ตั้ง timeout ที่ driver ใหม่ด้วย

### 1-5 (Low): `DATABASE_URL` ไม่ตั้ง จะ fallback เงียบ
- `server/src/db/client.ts:8` และ URL เดียวกันเขียนซ้ำใน `drizzle.config.ts:12`, `assessment/repositories/seed.ts:8`
- เหตุการณ์ (วิเคราะห์): บนระบบ deploy ที่ลืมตั้งค่า จะไม่ล้มตอนสตาร์ท แต่ล้มตอนมี request
- แนวทาง: ให้ entry ของ production บังคับว่าต้องมีค่า

### 1-6 (Low, วิเคราะห์): cache ล้มแบบเงียบ และ retry ค้างเบื้องหลัง
- `server/src/cache/cache-aside.ts:60,68` กลืน error โดยไม่ log: Upstash ล่มหรือโควตาหมดจะไม่มีใครรู้
- `server/src/cache/upstash-cache.ts:24` ใช้ retry ค่าเริ่มต้น 5 ครั้ง (backoff `exp(n)*50` ms) timeout 300 ms ไม่ได้ยกเลิก request จริง ตอนล่มจึงมี request ค้างหลายวินาที
- แนวทาง: log เตือนแบบจำกัดความถี่ โดยไม่ใส่ค่าหรือ token และตั้ง `retry` ให้น้อยลง

### 1-7 (Low, วิเคราะห์): error บางทางไม่อยู่ในรูป `{ error: { code, message } }`
- `server/src/errors.ts:51` คืน response ของ `HTTPException` ตรงๆ (เกี่ยวกับ 415 จะสรุปในข้อ 7)
- `server/src/app.ts` ไม่มี `app.notFound`: path ที่ไม่มีได้ข้อความธรรมดา

### สิ่งที่ตรวจแล้วไม่พบปัญหา
- tracked และประวัติ git มีแค่ `.env.example`, `server/.env` ถูก ignore, ค้นรูปแบบ secret ของ Google, Upstash, Better Auth ในประวัติไม่พบ
- cache fail-open: get/set มี timeout, `set` ถูก await, ค่าจาก cache ผ่าน schema ก่อนใช้, error จาก DB ไม่ถูกกลืน
- cache key มาจากค่าใน DB เท่านั้นตามที่คอมเมนต์ระบุ (ตรวจ call site อีกครั้งในข้อ 5)
- `cacheFromEnv` และ `cache:smoke` ไม่พิมพ์ค่า secret
- 500 ไม่ส่งข้อความ error จริงกลับ client (มีเทสใน `app.test.ts`)

ส่งต่อ: security headers, CORS, ขนาด body, 415 ไปข้อ 7

## ข้อ 2: ฐานข้อมูล (2026-12-03)

ไฟล์ที่ตรวจ: `schema.ts` ทั้ง 3 context, `drizzle/0000`-`0008` และ `_journal.json`, `seed.ts`, `seed-reference-data.ts`, `seed-data.ts` (ตรวจโครงสร้างและกฎ ไม่ได้พิสูจน์อักษรข้อความ), repository ทุกไฟล์, `reference-data.test.ts`

ไม่พบ Critical หรือ High

### 2-1 (Medium, ยืนยันแล้ว): `db:seed` ไม่อัปเดตและไม่ลบข้อมูลอ้างอิงเดิม โดยไม่มี error
- `server/src/assessment/repositories/seed-reference-data.ts:13-18` ใช้ `onConflictDoNothing` และไม่มี transaction
- ยืนยันแล้ว (ใน transaction ที่ rollback บน `mbti_test`): แก้ `house` เป็นค่าเก่าและเพิ่มแถว compatibility เกินมา 1 แถว แล้ว seed ซ้ำ ค่าเก่าและแถวเกินยังอยู่
- เหตุการณ์: เคยเกิดแล้วใน CONTENT-1 (`mbti_test` มี 112 แถวแทน 80) ถ้าเกิดบนฐาน production จะได้เนื้อหาและความเข้ากันผิด และการขยับ `COMPAT_CACHE_KEY_VERSION` จะแคชค่าผิดนั้นต่อ
- ความล้มกลางทาง (วิเคราะห์): ไม่มี transaction จึงเหลือข้อมูลอ้างอิงครึ่งเดียวได้
- แนวทาง: ก่อน deploy ตัดสินใจวิธีแก้ข้อมูลอ้างอิง (upsert และลบแถวเกินใน transaction เดียว หรือ data migration) การเปลี่ยนนี้เปลี่ยนพฤติกรรม ต้องตกลงกันก่อน

### 2-2 (Low, วิเคราะห์): constraint ยังไม่บังคับกฎบางข้อ
- `server/src/assessment/repositories/schema.ts:73`: check เป็น `OR` แถวหนึ่งจึงมีทั้ง `user_id` และ `guest_token` ได้ ถ้าเกิดขึ้น guest token อาจยังใช้เข้าถึงผลที่มีเจ้าของแล้ว (ตรวจโค้ดฝั่งอ่านและเขียนต่อในข้อ 4-5)
- `schema.ts:58-63`: ไม่มีอะไรบังคับว่า `matched_character_id` เป็นตัวละครของ `mbti_type` เดียวกัน
- แนวทาง: check แบบมีได้อย่างเดียว (XOR) และ composite FK ถ้าต้องการให้ DB บังคับ

### 2-3 (Low, วิเคราะห์): ผลของ guest ไม่มีวันหมดอายุ
- `test_result` ไม่มี job หรือกติกาลบแถว guest ที่ไม่ถูก claim และ `guest_token` ใช้ได้ตลอดไป
- เหตุการณ์: เมื่อรวมกับการไม่มี rate limit (SD-1) ตารางโตได้ไม่จำกัด
- แนวทาง: กำหนดอายุข้อมูล guest (แถวที่มี share link ต้องคิดแยก เพราะ FK เป็น `restrict`)

### 2-4 (Low, วิเคราะห์): ไม่มีทางลบบัญชี
- `test_result.user_id` และ `share_link.result_id` เป็น `restrict` ผู้ใช้ที่มีผลจึงลบไม่ได้จนกว่าจะลบลูกก่อน และยังไม่มี endpoint ลบ
- แนวทาง: ออกแบบลำดับการลบก่อน production (คำขอลบข้อมูลส่วนบุคคล)

### 2-5 (Low, วิเคราะห์): OAuth token น่าจะเก็บเป็น plaintext
- `server/src/identity/repositories/schema.ts:48-50` เป็น `text` และ `auth.ts` ไม่ได้ตั้งการเข้ารหัส (ยืนยันพฤติกรรมของ Better Auth ต่อในข้อ 3)

### สิ่งที่ตรวจแล้วไม่พบปัญหา
- schema ในโค้ดตรงกับ snapshot ของ migration ล่าสุด ไม่มี migration ค้าง (เทียบด้วย `drizzle-kit/api` ไม่เขียนไฟล์)
- ข้อมูลอ้างอิงในฐาน dev ตรงกับ `seed-data.ts` ทั้ง 3 ตาราง (อ่านแบบ read only)
- FK, unique และ index รองรับ query ที่มีอยู่: `guest_token`, `share_link.token`, `share_link.result_id`, PK ของ compatibility, index ของ `GET /results` ตรงกับ `ORDER BY`
- query ทุกตัวใช้ Drizzle builder ที่ส่งค่าเป็นพารามิเตอร์ ไม่พบการต่อ string
- query แบบ list และ claim ไม่ select `user_id` / `guest_token`
- claim เป็น `UPDATE` มีเงื่อนไขคำสั่งเดียว และสร้าง share link เป็น `INSERT ... ON CONFLICT` คำสั่งเดียว
- migration `0002` ย้าย `house` ก่อนลบคอลัมน์ `0005` และ `0006` ถ้าข้อมูลไม่เข้ากันจะล้มให้เห็น ไม่ลบข้อมูลเงียบๆ

## ข้อ 3: Identity (2026-12-03)

ไฟล์ที่ตรวจ: ทุกไฟล์ใน `src/identity/` (`me.controllers.test.ts` ตรวจเฉพาะรายชื่อเคส) และค่าเริ่มต้นของ `better-auth@1.7.28`
วิธีทดลอง: สคริปต์ใน scratchpad ยิง `createApp` กับฐาน `mbti_test` โดยปลอม token endpoint ของ Google แล้วล้างข้อมูลหลังจบ

ไม่พบ Critical หรือ High

### 3-1 (Medium, ยืนยันแล้ว): JavaScript อ่าน session token และ Google token ได้ผ่าน endpoint ที่แอปไม่ได้ใช้
- `server/src/app.ts` ส่ง `/api/auth/*` ทุก path ให้ Better Auth
- `GET /api/auth/get-session` และ `GET /api/auth/list-sessions` คืน field `token` ของ session
- `POST /api/auth/get-access-token` คืน access token ของ Google และ `idToken`
- เหตุการณ์ (วิเคราะห์ ต้องมี XSS ในหน้าบ้านก่อน ซึ่งยังไม่มีหน้าบ้าน): สคริปต์ขโมย token ออกไปใช้ต่อจากเครื่องอื่นได้ แม้ cookie จะเป็น `HttpOnly`
- แนวทาง: ปิด path ที่ไม่ใช้ด้วย `disabledPaths` และดูว่าจะตัด `token` ออกจาก response ของ session ได้อย่างไร

### 3-2 (Medium, ยืนยันแล้วว่าปิดเมื่อไม่ตั้ง NODE_ENV): rate limit ของ auth ขึ้นกับ `NODE_ENV`
- `server/src/identity/auth.ts:42` ไม่ได้ตั้ง `rateLimit` ค่าเริ่มต้นเปิดเฉพาะ `NODE_ENV=production`
- ยืนยันแล้ว: ยิง `get-session` 130 ครั้งติดกันโดยไม่ตั้ง `NODE_ENV` ไม่ถูกจำกัด
- เหตุการณ์ (วิเคราะห์): runtime ที่ไม่ตั้งค่านี้จะไม่มีการจำกัดเลย และถึงเปิด ที่เก็บค่าเริ่มต้นเป็น memory ซึ่งบน Workers แยกกันต่อ isolate
- แนวทาง: ตั้ง `rateLimit` และที่เก็บให้ชัดเจน ตัดสินพร้อม SD-1 (ข้อ 7)

### 3-3 (Low, ยืนยันแล้ว): `update-user` รับชื่อยาว 100,000 ตัวอักษร และ `image` เป็น `javascript:`
- `POST /api/auth/update-user` ตอบ 200 และ `/api/me` คืนค่านั้นกลับมา
- ผลกระทบ (วิเคราะห์): แก้ได้เฉพาะของตัวเอง และ SharedResultView ไม่แสดงข้อมูลผู้ใช้ แต่หน้าบ้านที่เอา `image` ไปใส่ลิงก์ต้องระวัง
- แนวทาง: ปิด path นี้ถ้าไม่ใช้ หรือ validate ด้วย database hook

### 3-4 (Low, ยืนยันแล้ว, ปิดข้อสงสัย 2-5): OAuth token เก็บเป็น plaintext
- `account.access_token` และ `refresh_token` ในฐานตรงกับค่าที่ได้จาก token endpoint
- แอปไม่ได้ใช้ token เหล่านี้
- แนวทาง: `account.encryptOAuthTokens: true` หรือไม่เก็บ

### 3-5 (Low): config ของ auth ไม่ได้บังคับความปลอดภัย
- `server/src/identity/auth.ts:15-23` เช็กแค่ว่าไม่ว่าง secret สั้นจะได้แค่ warning จาก Better Auth (ยืนยันจากซอร์สของ library)
- `auth.ts:55` `Secure` cookie ขึ้นกับว่า `BETTER_AUTH_URL` ขึ้นต้นด้วย `https://` ถ้าตั้งผิดบน production จะไม่มี `Secure` โดยไม่มี error (วิเคราะห์)
- แนวทาง: entry ของ production บังคับความยาว secret และ `https`

### สิ่งที่ตรวจแล้วไม่พบปัญหา (ยืนยันด้วยการทดลอง)
- cookie session: `HttpOnly`, `SameSite=Lax`, อายุ 7 วัน
- POST ที่มี cookie แต่ `Origin` เป็นเว็บอื่นหรือไม่มี ได้ 403
- `callbackURL` ไปเว็บอื่น รวมแบบ `//evil.example` ได้ 403
- สมัครด้วยอีเมลและรหัสผ่านถูกปิด, `delete-user` ถูกปิด

### สิ่งที่ตรวจแล้วไม่พบปัญหา (จากการอ่านโค้ดและเทสที่ผ่าน)
- `requireAuth` ปฏิเสธเป็นค่าเริ่มต้น, 401 body เดียวทุกกรณี, error จาก DB ได้ 500 ไม่ใช่ 401
- `/api/me` คืนเฉพาะ 4 field แบบ whitelist
- `optionalAuth` เอาตัวตนจาก session เท่านั้น
- หน้า auth test mount ใน `dev.ts` เท่านั้น และแสดง `?error=` ด้วย `textContent`
- sign-out ลบ session ในฐาน cookie เก่าใช้ไม่ได้

## ข้อ 4: Assessment ฝั่งเขียน (2026-12-03)

ไฟล์ที่ตรวจ: controller, service, repository, schema ของ submit test และ claim, `result-errors.ts`, `scoring.ts`, `breakdown.ts`, `question-bank.ts`, `character-profile.ts`, `breakdown.schema.ts`, `character.schema.ts`, ADR-003, ADR-005 (ไฟล์เทสตรวจเฉพาะรายชื่อเคส)

ไม่พบ Critical, High หรือ Medium

### 4-1 (Low, วิเคราะห์): `guest_token` เก็บในฐานเป็นค่าตรง
- `server/src/assessment/services/submit-test.services.ts:50`, `claim-result.repository.ts:27`
- token นี้ใช้แทนตัวตนของ guest ได้ คนที่อ่านฐานหรือ backup ได้ (หรืออ่าน log ตาม 1-1) นำไป claim ผลเป็นของตัวเองได้
- แนวทาง: เก็บ hash แล้วเทียบ hash ระดับความสำคัญต่ำ เพราะข้อมูลคือผลทดสอบเพื่อความบันเทิง และ token ถูกล้างเมื่อ claim

### 4-2 (Low, ช่องว่างของฟีเจอร์): ไม่มี endpoint ส่งคำถาม และข้อความคำถามยังเป็น placeholder
- `server/src/assessment/services/question-bank.ts:38` ข้อความมี `(pole=...)` และ `app.ts` ไม่มี route ที่ส่งคำถาม
- เหตุการณ์ (วิเคราะห์): หน้าบ้านต้องคัดลอกคำถามไปเอง ถ้าลำดับหรือ id ไม่ตรงกับ backend คะแนนจะผิดโดยไม่มี error
- แนวทาง: ตัดสินก่อนเริ่มหน้าบ้านว่าจะมี `GET /questions` (ไม่ส่ง `pole`) หรือแชร์ไฟล์เดียวกัน

### ข้อควรรู้สำหรับหน้าบ้าน (ไม่ใช่ bug)
- session หมดอายุตอนส่งคำตอบ ผลจะถูกบันทึกเป็น guest โดยไม่มี 401 หน้าบ้านต้องเก็บ `guestToken` เมื่อได้ค่ากลับมาแม้คิดว่า login อยู่

### สิ่งที่ตรวจแล้วไม่พบปัญหา
- เจ้าของผลมาจาก session หรือ UUID ที่ server สุ่มเท่านั้น ไม่รับ user id จาก client
- คำตอบต้องครบ 24 id ไม่ซ้ำ ค่า 1-5 เป็นจำนวนเต็ม
- การคำนวณตรงกับ ADR-005: weight -2..+2, สัดส่วน 4:2, เสมอได้ตัวอักษรแรก
- percentage สมมาตรครบทุก net -12..+12 และได้ 50 เฉพาะ net 0 (ยืนยันแล้วด้วยสคริปต์)
- claim เป็น `UPDATE` มีเงื่อนไขคำสั่งเดียวใน transaction ตรงกับ ADR-003 และหมายเหตุ 404, มีเทสสองคนแย่งกัน
- token ที่ไม่ใช่ UUID ไม่ถึง query จึงไม่เกิด 500
- claim ต้องมี header `X-Guest-Token` ซึ่งเว็บอื่นส่งข้าม origin ไม่ได้ถ้าไม่เปิด CORS (วิเคราะห์)
- submit ไม่มี transaction แต่มีคำสั่งเขียนเดียว และสร้างทุกอย่างที่ throw ได้ก่อน insert
- โค้ดที่เขียน `test_result` ตั้งเจ้าของอย่างใดอย่างหนึ่งเสมอ ความเสี่ยง 2-2 จึงเหลือเฉพาะการเขียนจากทางอื่น
- body ใหญ่ผิดรูป: 500,000 รายการ (1.4 MB) ตอบ 400 ใน 31 ms, memory เพิ่ม 43 MB (ยืนยันแล้ว) validation ไม่ขยายต้นทุนผิดปกติ แต่ยังไม่มีเพดานขนาด body (ข้อ 7)

ส่งต่อ: rate limit ของ submit และ claim, 415 ไปข้อ 7

## ข้อ 5: Assessment ฝั่งอ่าน (2026-12-03)

ไฟล์ที่ตรวจ: controller, service, schema ของ get result และ list results, `pagination.ts`, `compatibility-cache.ts`, `public/index.ts` (repository อ่านแล้วในข้อ 2, ไฟล์เทสตรวจเฉพาะรายชื่อเคส)

ไม่พบ Critical, High หรือ Medium

### 5-1 (Low, ยืนยันแล้ว): ตัวพิมพ์ของ guest token ให้ผลไม่ตรงกันระหว่าง endpoint
- `server/src/assessment/services/get-result.services.ts:56` เทียบ string ตรงตัว ส่วน claim เทียบในคอลัมน์ `uuid` ของ Postgres ซึ่งไม่สนตัวพิมพ์
- ยืนยันแล้ว: token ตัวพิมพ์ใหญ่ได้ 404 จาก `GET /results/:resultId` แต่เงื่อนไข `UPDATE` ของ claim จับคู่ได้
- ผลกระทบ: ไม่เป็นช่องโหว่ (ต้องมี token อยู่แล้ว) แต่ client ที่เปลี่ยนตัวพิมพ์จะได้ 404 ที่หาสาเหตุยาก `isOwner` ใช้กับ share และ compare ด้วย
- แนวทาง: `toLowerCase()` token ก่อนเทียบใน `isOwner`

### 5-2 (Low, วิเคราะห์): cache key ไม่แยกตาม environment
- `server/src/assessment/services/compatibility-cache.ts:20` key คือ `type-compat:v2:<TYPE>`
- เหตุการณ์: ถ้า dev กับ production ใช้ Upstash ฐานเดียวกันและ seed ต่างกัน จะอ่านค่าของกันและกัน และรายการว่าง `[]` (เช่น ยังไม่ได้ seed) ผ่าน schema จึงถูกแคชได้ 24 ชม.
- แนวทาง: ใช้ Upstash คนละฐานต่อ environment และไม่แคชรายการว่าง

### 5-3 (Low, วิเคราะห์): `public/index.ts` ส่งออกตาราง `testResult` ทั้งตาราง
- `server/src/assessment/public/index.ts:17` คอมเมนต์ระบุว่าใช้กับ FK เท่านั้น แต่ไม่มีกฎหรือเทสห้าม Sharing query ตารางนี้ตรง ซึ่งจะข้าม ownership check ได้
- ตอนนี้ใช้แค่ใน `sharing/repositories/schema.ts` (ยืนยันแล้วด้วยการค้น)
- แนวทาง: กฎ dependency หรือเทสที่ให้ import `testResult` ได้จาก `sharing/repositories/schema.ts` เท่านั้น

### ข้อควรรู้สำหรับหน้าบ้าน (ไม่ใช่ bug)
- หลัง claim แล้วต้องเลิกส่ง `X-Guest-Token` ของผลนั้น เพราะ token มาก่อน session และไม่ fallback จึงได้ 404 แม้เป็นเจ้าของ

### สิ่งที่ตรวจแล้วไม่พบปัญหา
- ownership check มาก่อนทั้ง cache และการประกอบ response, ผลที่ไม่มีกับผลของคนอื่นได้ 404 เหมือนกัน (มีเทส BOLA)
- `GET /results` เอา user id จาก session เท่านั้น, ขนาดหน้าคงที่ 10, `page` จำกัด 1-1000 และปฏิเสธรูปแบบกำกวม
- response เป็น whitelist ไม่มี `user_id`, `guest_token`, character id
- cache key มาจากค่าในฐาน ไม่มีข้อมูลผู้ใช้ใน key หรือ value (มีเทส)
- version ของ cache key (`v2`) ตรงกับกฎ compatibility ปัจจุบัน
- การโหลดผลแบบไม่ตรวจเจ้าของ (`findResultAfterShareTokenCheck`) บังคับด้วย type `ShareVerifiedResultId` ซึ่ง cast ที่เดียว
- การเทียบ token ด้วย `===` ไม่นับเป็นความเสี่ยง เพราะเป็น UUID สุ่ม

ส่งต่อ: `Cache-Control` ของ response ที่มีข้อมูลผู้ใช้ ไปข้อ 7

## ข้อ 6: Sharing (2026-12-03)

ไฟล์ที่ตรวจ: ทุกไฟล์ production ใน `src/sharing/`, ADR-006, `create-share.race.test.ts`, `share-verified-cast.test.ts`, `compatibility-label.test.ts` (บางส่วน), `share-*.test.ts` (เฉพาะรายชื่อเคส)

ไม่พบ Critical, High หรือ Medium

### 6-1 (Low, ความเสี่ยงที่ ADR-006 ยอมรับแล้ว): ปิดลิงก์แชร์ไม่ได้
- ไม่มีวันหมดอายุ ไม่มี endpoint เพิกถอน และ FK เป็น `restrict` (`server/src/sharing/repositories/schema.ts:12`)
- เหตุการณ์: ลิงก์ที่ส่งผิดที่เปิดได้ตลอด และคนที่เคยได้ `guest_token` ไปสร้างลิงก์ไว้ เจ้าของที่ claim ภายหลังก็ปิดไม่ได้
- ข้อมูลที่เปิดเป็นแบบ anonymous ผลกระทบจึงต่ำ
- แนวทาง: เพิ่มการเพิกถอนเมื่อมีหน้าจัดการผลของผู้ใช้ (คู่กับ 2-4)

### 6-2 (Low, วิเคราะห์): เทสล็อกการ cast `ShareVerifiedResultId` มีช่องหลบ
- `server/src/share-verified-cast.test.ts:9` จับเฉพาะ `as ShareVerifiedResultId` และ `<ShareVerifiedResultId>`
- เหตุการณ์: `findResultAfterShareTokenCheck(db, id as never)` ผ่านทั้ง type และเทส แล้วโหลดผลโดยไม่ตรวจเจ้าของ
- ตอนนี้ไม่มีโค้ดแบบนี้ (ผู้เรียกมี 2 ไฟล์ ใช้ id จาก share token)
- แนวทาง: เพิ่มเทสล็อกรายชื่อไฟล์ที่เรียกฟังก์ชันนี้ หรือยอมรับและตรวจตอนรีวิว

### สิ่งที่ตรวจแล้วไม่พบปัญหา
- SharedResultView สร้างแบบ allowlist ทีละ field, query select 6 คอลัมน์ ไม่มีข้อมูลเจ้าของ คะแนน วันที่ หรือ id
- `GET /share/:shareToken` ไม่อ่าน credential ใดเลย
- 1 ผล = 1 ลิงก์: unique constraint และ `INSERT ... ON CONFLICT DO NOTHING`, เทส race เปิด transaction ค้างไว้จริงและ assert ผลลัพธ์ตรงตัว
- token สุ่มด้วย `crypto.randomUUID()`
- compare: ต้องมีหลักฐาน, ตรวจเจ้าของ `myResultId`, ผลที่ไม่มีกับผลของคนอื่นได้ 404 เดียวกัน, ไม่รับ type จาก client
- ลำดับ label ตรงกับ ADR-006: SAME_TYPE, GOLDEN_PAIR, ตาราง, NEUTRAL
- `guest_token` จาก header ไม่ถูกส่งเข้า query (เทียบในโค้ด) จึงใส่ค่าที่ไม่ใช่ UUID แล้วไม่เกิด 500
- ช่องว่างระหว่างตรวจเจ้าของกับ insert ของ `POST /share` เป็นไปตามที่ ADR-006 ยอมรับ

ส่งต่อ: 415 ของ `POST /share` และ SD-1 ไปข้อ 7, หนี้เทส race ไปข้อ 8

## ข้อ 7: ความปลอดภัยข้ามระบบ (2026-12-03)

วิธี: ยิง request เข้า `createApp` ในกระบวนการเดียวกับฐาน `mbti_test` แล้วล้างข้อมูล ผลของ proxy หรือ CDN จริงยังไม่ได้ทดสอบ

ไม่พบ Critical หรือ High ในสภาพปัจจุบัน (ยังไม่ deploy) **7-1 และ 7-2 ควรแก้ก่อนเปิดสู่สาธารณะ**

### 7-1 (Medium, ยืนยันแล้ว): ไม่มี rate limit ของ endpoint ธุรกิจ (SD-1)
- `POST /test/submit`, `POST /share`, `GET /share/:shareToken`, compare, claim ไม่มีการจำกัด เปิดดูลิงก์ 200 ครั้งติดกันได้ 200 ทั้งหมด
- เหตุการณ์ (วิเคราะห์): สคริปต์ยิง `POST /test/submit` โดยไม่ต้อง login เพิ่มแถวได้ไม่จำกัดจนเต็มโควตาฐาน (คู่กับ 2-3)
- การเดา UUID ของผลหรือลิงก์ไม่เป็นความเสี่ยงจริง
- แนวทาง: Cloudflare Rate Limiting ตามแผน โดยเริ่มที่ `POST /test/submit` และรวม `/api/auth/*` (3-2)

### 7-2 (Medium, ยืนยันแล้ว): ไม่มีเพดานขนาด body
- ส่ง body 20 MB (คำตอบถูกต้องพร้อม field ขยะ) ได้ 201
- เหตุการณ์ (วิเคราะห์): request ใหญ่พร้อมกันหลายตัวใช้ memory และ CPU ของ server โดยไม่ต้อง login
- แนวทาง: `bodyLimit` ของ Hono ใน `createApp` เพดานไม่กี่สิบ KB และตอบ 413 ในรูป error กลาง

### 7-3 (Low, ยืนยันแล้ว): 415 และ 404 ของ path ไม่อยู่ในรูป error กลาง
- `POST /test/submit` และ `POST /share` ที่เป็น `text/plain`, form หรือไม่มี `Content-Type` ได้ 415 `Unsupported Media Type` แบบข้อความธรรมดา และไม่ประกาศใน OpenAPI ไม่มีข้อมูลภายในรั่ว
- ต้นทาง: `server/src/errors.ts:51` คืน `err.getResponse()` และ `onError` ของ 2 route แปลงเฉพาะ status 400
- path ที่ไม่มีหรือ method ผิดได้ `404 Not Found` ข้อความธรรมดา (ยืนยัน 1-7)
- แนวทาง: แปลง 415 ใน `globalErrorHandler`, เพิ่ม `app.notFound`, ประกาศ 415 ใน OpenAPI และมีเทสล็อก

### 7-4 (Low, ยืนยันแล้ว): response ที่มีข้อมูลผู้ใช้ไม่มี `Cache-Control` และไม่มี security headers
- `GET /results/:resultId` และ `/api/me` มีแค่ `content-type` ส่วน `/api/auth/get-session` มี `no-store`
- เหตุการณ์ (วิเคราะห์): proxy หรือกติกา cache ที่ตั้งกว้างอาจเก็บผลของคนหนึ่งตาม URL แล้วส่งให้คนอื่น
- แนวทาง: `Cache-Control: no-store` สำหรับ response ที่ต้องมีหลักฐานตัวตน และ `secureHeaders()` ของ Hono

### 7-5 (ข้อควรรู้ก่อนทำหน้าบ้านและ deploy)
- ไม่มี CORS: preflight จากเว็บอื่นได้ 404 ซึ่งเป็นค่าที่ปลอดภัย ถ้าหน้าบ้านอยู่คนละ origin ต้องระบุ origin ตายตัว (ห้ามสะท้อน `Origin` คู่กับ credentials) และตั้ง `trustedOrigins` ของ Better Auth
- ยังไม่มี entry ของ production มีแต่ `dev.ts` ข้อแก้เรื่อง limit, headers ควรอยู่ใน `createApp` เพื่อให้ entry ใหม่ได้ด้วย

### ตาราง endpoint

| Endpoint | ใครเรียกได้ | ตรวจเจ้าของที่ไหน |
|---|---|---|
| `POST /test/submit` | ทุกคน | ไม่ต้อง (สร้างใหม่ เจ้าของจาก session หรือ token ที่สุ่ม) |
| `GET /results/:resultId` | guest token หรือ session | `isOwner` ใน `get-result.services.ts` |
| `GET /results` | session | `WHERE user_id` จาก session |
| `POST /results/:resultId/claim` | session และ guest token | เงื่อนไขใน `UPDATE` |
| `GET /api/me` | session | ข้อมูลจาก session |
| `POST /share` | guest token หรือ session | `findOwnedResult` (`isOwner`) |
| `GET /share/:shareToken` | ทุกคนที่มีลิงก์ | share token คือสิทธิ์ |
| `GET /share/:shareToken/compare` | ลิงก์ และ guest token หรือ session | `findOwnedResult` |
| `/api/auth/*` | ตาม Better Auth | Better Auth (ดู 3-1) |

### เทียบ OWASP API Security Top 10 (2023)

| ข้อ | ผล |
|---|---|
| API1 Object level authorization | ผ่าน |
| API2 Authentication | ผ่านเป็นหลัก ดู 3-1, 3-2, 3-5 |
| API3 Object property level authorization | endpoint ของแอปผ่าน ดู 3-3 ของ `update-user` |
| API4 Resource consumption | **ไม่ผ่าน**: 7-1, 7-2, 2-3 |
| API5 Function level authorization | ไม่มีฟังก์ชัน admin |
| API6 Sensitive business flows | ผูกกับ 7-1 |
| API7 SSRF | ไม่พบการ fetch URL ที่ผู้ใช้ส่งมา |
| API8 Misconfiguration | ดู 1-1, 1-2, 1-3, 7-4 |
| API9 Inventory | `/api/auth/*` ไม่อยู่ใน OpenAPI โดยตั้งใจ แต่เปิดมากกว่าที่ใช้ (3-1) |
| API10 Unsafe consumption | ค่าจาก cache ถูก validate, Google ผ่าน Better Auth |

## ข้อ 8: เทส กฎสถาปัตยกรรม และเอกสาร (2026-12-03)

ไฟล์ที่ตรวจ: `db/testing/*`, `dependency-rules.test.ts`, `.dependency-cruiser.cjs`, `error-responses.test.ts` (ส่วนต้น), ADR-001, 002, 004, 006, `docs/architecture.md`, HANDOFF ของ submit-test
ไฟล์เทสอื่นตรวจแค่รายชื่อเคส ไม่ได้อ่านทุก assertion และไม่ได้วัด coverage (โปรเจกต์ไม่มีเครื่องมือ)

ไม่พบ Critical หรือ High

### 8-1 (Medium, ยืนยันจากซอร์สของ library ยังไม่ได้รันกับ Neon): แผน deploy ที่จดไว้จะทำให้ claim พัง
- `.scratch/submit-test/HANDOFF.md:92` วางแผนใช้ Neon HTTP driver แทน `pg`
- `drizzle-orm/neon-http/session.js:152` โยน `No transactions support in neon-http driver`
- `server/src/assessment/services/claim-result.services.ts:23` ใช้ `db.transaction()`
- เหตุการณ์: เปลี่ยน driver ตามแผน แล้ว claim ได้ 500 ทุกครั้ง เทสปัจจุบันใช้ `pg` จึงจับไม่ได้
- ADR-002 เลือก Neon เพื่อใช้ interactive transaction
- แนวทาง: ใช้ driver ที่รองรับ transaction (`drizzle-orm/neon-serverless` แบบ WebSocket หรือ Hyperdrive กับ `pg`) แก้บันทึกแผนเดิม และมี smoke test ของ claim บน driver จริง

### 8-2 (Low): ไม่มี CI
- ไม่มี `.github/` คำสั่ง `bun run verify` รันด้วยมือเท่านั้น
- แนวทาง: workflow ที่รัน `verify` กับ Postgres service โดยไม่ต่อฐานจริงตามกฎใน CLAUDE.md

### 8-3 (Low): เอกสารล้าสมัย
- `docs/architecture.md` และ `docs/deps.html` แก้ล่าสุด 2026-11-25 ไม่มี Sharing และ cache
- `docs/adr/006-sharing-share-link-and-compare.md:91` ยังบอกว่า 415 ยังไม่ได้ทดสอบ (ยืนยันแล้วใน 7-3)
- แนวทาง: สร้างกราฟใหม่หรือลบ และอัปเดต ADR-006 ตอนแก้ 415

### 8-4 (Low): จุดเสี่ยงที่ยังไม่มีเทส
- 415 (7-3), เพดาน body (7-2), การตัด secret ออกจาก log (1-1)
- ตัวพิมพ์ของ guest token (5-1)
- claim ระหว่างตรวจเจ้าของกับ insert ของ `POST /share` (ADR-006 ระบุไว้)
- driver ของ production (8-1)
- แนวทาง: เพิ่มเทสพร้อมการแก้แต่ละข้อ

### หนี้เทส race ของ create-share
- `create-share.race.test.ts:80` เก็บแค่ `String(error)` แต่บรรทัด 82 assert ผลสำเร็จแบบตรงตัว error ใดๆ ก็ทำให้เทสแดง ความถูกต้องของเทสไม่เสีย ขาดแค่ข้อมูลวินิจฉัย (`error.cause.code`)

### สิ่งที่ตรวจแล้วไม่พบปัญหา
- guard ของฐาน test: เช็กชื่อก่อนต่อ, ถาม `current_database()` ก่อน migrate และก่อนลบทุกครั้ง, ไม่พิมพ์ URL ใน error
- เทสกฎ dependency รัน depcruise จริงกับ fixture ใน tmpdir ครบทุกกฎและทุกรูปแบบ import รวม `import type`
- error body ของ API ถูกล็อกด้วยเทส

## ข้อ 9: สรุปผล (2026-12-03, HEAD `6287ac2`)

**Critical 0 · High 0 · Medium 8 · Low 23** (นับ 2-5 รวมกับ 3-4 และ 1-7 รวมกับ 7-3)

ภาพรวม: การตรวจสิทธิ์เจ้าของ, การ validate input, query แบบพารามิเตอร์, claim และการสร้างลิงก์ที่ทนต่อ request พร้อมกัน ผ่าน ช่องว่างหลักอยู่ที่ความพร้อมก่อน deploy
ระดับความรุนแรงประเมินตามสภาพที่ยังไม่ deploy ถ้าจะเปิดสู่สาธารณะ 7-1 และ 7-2 ต้องเสร็จก่อน

### Medium

| ID | เรื่อง | ขนาดงานโดยประมาณ |
|---|---|---|
| 1-1 | secret ลง log เมื่อ query ล้ม | เล็ก |
| 1-2 | Postgres dev เปิดออก network | เล็กมาก |
| 2-1 | `db:seed` ไม่อัปเดตข้อมูลเดิม | กลาง ต้องตัดสินใจก่อน |
| 3-1 | JavaScript อ่าน session token และ Google token ได้ | เล็กถึงกลาง |
| 3-2 | rate limit ของ auth ขึ้นกับ `NODE_ENV` | เล็ก |
| 7-1 | ไม่มี rate limit ของ endpoint ธุรกิจ (SD-1) | กลาง ผูกกับการ deploy |
| 7-2 | ไม่มีเพดานขนาด body | เล็ก |
| 8-1 | แผน Neon HTTP จะทำให้ claim พัง | แก้แผนก่อน แล้วทำตอน deploy |

### ลำดับการแก้ที่เสนอ (ขนาดงานเป็นการประเมิน)

1. **แก้ได้เลย:** 1-2, 1-3 (ผูก `127.0.0.1`), 1-1 (log), 7-2 (`bodyLimit`), 7-3 (415 และ 404)
2. **ก่อนเริ่มหน้าบ้าน:** 3-1 และ 3-3 (ปิด path ของ Better Auth ที่ไม่ใช้), 4-2 (ทางส่งคำถาม), 7-5 (CORS และ `trustedOrigins`), 5-1
3. **ก่อน deploy:** 8-1 (เลือก driver), 2-1 (วิธีอัปเดตข้อมูลอ้างอิง), 7-1 และ 3-2 (rate limit), 7-4, 3-4, 3-5, 1-4, 1-5, 5-2, 8-2
4. **backlog:** B-1, 1-6, 2-2, 2-3, 2-4, 4-1, 5-3, 6-1, 6-2, 8-3

8-4 (เทสที่ขาด) ทำไปพร้อมการแก้แต่ละข้อ

### ขอบเขตที่รีวิวนี้ไม่ครอบคลุม
- ไฟล์เทสส่วนใหญ่ตรวจแค่รายชื่อเคส บางไฟล์ไม่ได้เปิดอ่าน ไม่ได้วัด coverage และไม่ได้ทำ mutation testing
- `bun.lock` และ `drizzle/meta/` ข้าม เพราะเป็นไฟล์ generate (ใช้ snapshot ล่าสุดเทียบ schema)
- ข้อความคำอธิบายตัวละครไม่ได้ตรวจทานเนื้อหา
- ไม่ได้ทดสอบกับ Google, Upstash, Neon หรือ Cloudflare จริง
- ข้อที่ติดป้าย "วิเคราะห์" ยังไม่ได้ทดสอบ

## สถานะการแก้ (2026-12-03): กลุ่ม "แก้ได้เลย" ยังไม่ commit

| ID | สถานะ | แก้ที่ | หลักฐาน |
|---|---|---|---|
| 1-2 | แก้แล้ว | `docker-compose.yml` | `docker port` ได้ `127.0.0.1:5433` |
| 1-3 | แก้แล้ว | `src/dev.ts` | `netstat` ฟังที่ `127.0.0.1`, `localhost` ยังใช้ได้ |
| 1-1 | แก้แล้ว | `redactForLog` ใน `src/errors.ts`, `logger` ใน `src/identity/auth.ts` | `src/log-redaction.test.ts` และสคริปต์ทดลองใต้ Bun ไม่พบค่าลับ |
| 7-2 | แก้แล้ว | `MAX_BODY_BYTES` (16 KB) ใน `src/app.ts` | `src/request-limits.test.ts`, ยิง server จริงได้ 413 รวมแบบ chunked |
| 7-3 | แก้แล้ว (ปิด 1-7 ส่วน 415 และ 404) | `src/errors.ts`, `src/app.ts`, OpenAPI ของ 2 route | `src/request-limits.test.ts` |

`bun run verify` เขียว: 33 ไฟล์ 545 เทส

พบเพิ่มระหว่างแก้ 1-1: logger ของ Better Auth พิมพ์ session token จริงเมื่อ query session ล้ม (ยืนยันแล้วก่อนแก้) ความรุนแรงของ 1-1 จึงสูงกว่าที่ประเมินในข้อ 1

ข้อจำกัดที่เหลือของ 1-1: ข้อความ error จาก Postgres เองอาจยกค่าที่ parse ไม่ได้มาแสดง (เช่น `22P02`) และ `console.error` ที่ library เรียกตรงโดยไม่ผ่าน logger จะไม่ถูกกรอง (ไม่พบในกรณีที่ทดลอง)

## สถานะการแก้ (2026-12-03): 3-1, 3-3, 5-1 ยังไม่ commit

| ID | สถานะ | แก้ที่ | หลักฐาน |
|---|---|---|---|
| 3-1 | แก้แล้ว | `AUTH_ENDPOINTS` ใน `src/app.ts`, `customSession` ใน `src/identity/auth.ts` | `src/identity/auth-surface.test.ts` |
| 3-3 | แก้แล้ว (`update-user` เข้าไม่ถึง) | เหมือน 3-1 | เทสเดียวกัน |
| 5-1 | แก้แล้ว | `isOwner` ใน `get-result.services.ts` | `src/guest-token-case.test.ts` |

`bun run verify` เขียว: 35 ไฟล์ 579 เทส ยังไม่ได้ทดลอง sign-in กับ Google จริงหลังแก้

เหลือของ 3-1: `POST /api/auth/sign-in/social` แบบส่ง `idToken` ยังคืน session token ใน body แต่เป็นของคนที่ถือ Google ID token นั้นเอง ไม่ใช่ของผู้ใช้ที่ login อยู่ (วิเคราะห์จากพฤติกรรมของ library ยังไม่ได้ทดสอบ)

## สถานะการแก้ (2026-12-03): 4-2, 7-5 และ prefix `/api` ยังไม่ commit

| ID | สถานะ | แก้ที่ | หลักฐาน |
|---|---|---|---|
| 7-5 | ตัดสินแล้ว: origin เดียว ไม่เปิด CORS | ADR-007, `API_BASE` ใน `src/app.ts`, `src/dev-routes.ts` | `src/api-prefix.test.ts`, `src/no-cors.test.ts` |
| 4-2 | แก้บางส่วน: มี `GET /api/questions` แล้ว **ข้อความจริงยังไม่ได้เขียน** | `list-questions.controllers.ts`, `question-bank.ts` | `list-questions.controllers.test.ts` |

`bun run verify` เขียว: 38 ไฟล์ 630 เทส · path ในหัวข้อก่อนหน้านี้ของรายงานเป็น path ก่อนย้ายไป `/api`

## สถานะการแก้ (2026-12-03): 2-1 ยังไม่ commit

| ID | สถานะ | แก้ที่ | หลักฐาน |
|---|---|---|---|
| 2-1 | แก้แล้ว (upsert ใน transaction เดียว ไม่ลบแถว) | `seed-reference-data.ts`, `reference-data-drift.ts` (ใหม่), `seed.ts` | `seed-upsert.test.ts` |

`bun run verify` เขียว: 39 ไฟล์ 639 เทส

Mutation (รันครั้งเดียวแต่ละข้อ แล้วคืนค่า ไม่มีเทสถาวรของ mutation): `onConflictDoNothing` ที่ `mbti_type_info`, `character`, `mbti_type_compatibility` ทีละตาราง และถอด transaction ออก แต่ละข้อทำให้เทสแดง 1 ตัวที่ assertion

ข้อจำกัด: แถวที่ seed ไม่มีแล้วยังค้างอยู่ `db:seed` รายงานคีย์และจบด้วย exit 1 ต้องตัดสินใจจัดการเอง
