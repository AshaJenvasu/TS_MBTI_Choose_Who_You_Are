# รายงานก่อนเริ่ม ③: Workers compat และ driver ของ Neon

งานนี้อ่านอย่างเดียว **ไม่มีขั้นลงมือต่อ** การอนุมัติหมายถึงรับรายงานแล้วเท่านั้น
ไม่ได้แก้ไฟล์ในโปรเจกต์ ไม่ได้ติดตั้ง ไม่ได้ deploy ไม่ได้รันเทส และไม่ได้เขียน HANDOFF.md (ไฟล์เดียวที่เขียนคือไฟล์นี้ ตามที่ plan mode กำหนด)

## 1. ข้อ 8-1, 7-1, 3-2, S-2 (ข้อเท็จจริงจากโค้ด)

**ทั้งสี่ข้อยังเป็นอยู่**

### 8-1 (Medium): แผนใช้ Neon HTTP จะทำให้ claim พัง
- ปัญหา: `drizzle-orm/neon-http` โยน `No transactions support in neon-http driver` (`session.js:152,158`) แต่ `server/src/assessment/services/claim-result.services.ts:23` ใช้ `db.transaction()`
- รายงานแนะนำ: ใช้ `drizzle-orm/neon-serverless` (WebSocket) หรือ Hyperdrive กับ `pg`, แก้บันทึกแผนเดิม, มี smoke test ของ claim บน driver จริง
- ตอนนี้: โค้ดยังใช้ `pg` จึงยังไม่พัง แต่บันทึกแผนยังไม่ถูกแก้ (`.scratch/submit-test/HANDOFF.md:92`)
- พบเพิ่ม: `docs/adr/002-tech-stack.md:25` ก็เขียนว่าต้องใช้ HTTP ซึ่งรายงานไม่ได้กล่าวถึง
- `seed-reference-data.ts:13` มีคอมเมนต์เตือนแล้ว

### 7-1 (Medium): ไม่มี rate limit ของ endpoint ธุรกิจ
- ปัญหา: submit, share, view share, compare, claim ยิงได้ไม่จำกัด และ submit ไม่ต้อง login
- ที่: มี `TODO(security-debt)` ใน `submit-test.controllers.ts:86`, `claim-result.controllers.ts:64`, `create-share.controllers.ts:101`, `view-share.controllers.ts:53`, `compare-share.controllers.ts:75`
- รายงานแนะนำ: Cloudflare Rate Limiting เริ่มที่ `POST /test/submit` และรวม `/api/auth/*`
- ตอนนี้: ยังไม่มี ใน `createApp` มีแค่ `bodyLimit` การแก้ S-1 จำกัดขนาดต่อแถว ไม่ได้จำกัดจำนวนแถว

### 3-2 (Medium): rate limit ของ auth ขึ้นกับ `NODE_ENV`
- ที่: `createAuth` ใน `server/src/identity/auth.ts:65-101` ไม่ได้ตั้ง `rateLimit`
- ค่าเริ่มต้นที่ติดตั้ง: `enabled = isProduction`, `storage = "memory"` (`better-auth/dist/context/create-context.mjs:170-176`)
- `isProduction` อ่าน `NODE_ENV` ครั้งเดียวตอนโหลด module (`@better-auth/core/dist/env/env-impl.mjs`)
- รายงานแนะนำ: ตั้ง `rateLimit` และที่เก็บให้ชัด ตัดสินพร้อม SD-1
- ตอนนี้: ยังเป็นแบบเดิม

### S-2 (Medium): IP ของ rate limit มาจาก header ที่ client กำหนดเอง
- ที่: `advanced` ใน `auth.ts:93-99` ไม่มี `ipAddress` (เลขบรรทัด `43-76` ในรายงานเลื่อนแล้ว)
- ค่าเริ่มต้นอ่าน `x-forwarded-for` (`@better-auth/core/dist/utils/ip.mjs:210,220`) ถ้าหา IP ไม่ได้ ทุกคนใช้ถังเดียวกันต่อ path โดย `/sign-in*` ให้ 3 ครั้งต่อ 10 วินาที
- รายงานแนะนำ: ตั้ง `advanced.ipAddress` ให้อ่านเฉพาะ header ที่ platform เขียน หรือกำหนด `trustedProxies`
- ตอนนี้: ยังเป็นแบบเดิม

## 2. Database driver (ข้อเท็จจริง)

`pg` 8.23.1 ผ่าน `drizzle-orm/node-postgres` (`drizzle-orm` 0.45.4)

| สร้างที่ | ใช้โดย |
|---|---|
| `server/src/db/client.ts:8-11` (`createDb`, `new pg.Pool`) | แอป เรียกที่ `dev.ts:8` |
| `server/src/assessment/repositories/seed.ts:9-12` (Pool ของตัวเอง) | `bun run db:seed` |
| ไฟล์เทสและ `db/testing/*` (Pool ของตัวเอง) | เทส |
| `server/drizzle.config.ts` | `drizzle-kit` |

- type `Db = NodePgDatabase` (`client.ts:4`) ผูกกับ driver นี้ และ `seed-reference-data.ts:2` import `NodePgDatabase` ตรง
- Pool ไม่มี timeout และไม่มี error listener (ข้อ 1-4 ยังอยู่)
- ยังไม่ได้ติดตั้ง `@neondatabase/serverless`

## 3. จุดที่ใช้ transaction

### โค้ดของแอป
| ที่ | ทำอะไร | ต้องอ่านผลก่อนตัดสินใจ **เขียน** ต่อไหม |
|---|---|---|
| `claim-result.services.ts:23` (runtime) | `UPDATE` มีเงื่อนไข แล้ว `SELECT` | **ไม่** หลัง `SELECT` ไม่มีการเขียน ผลของ `UPDATE` ไม่ถูกใช้ ผล `SELECT` ใช้แค่ตัดสินว่าจะ throw 404 (rollback) |
| `seed-reference-data.ts:17` (CLI และ test setup) | upsert 3 คำสั่ง | **ไม่** ไม่มีการอ่านข้างใน (`findReferenceDataDrift` อ่านหลัง transaction จบ) |

เทสเท่านั้น: `seed-upsert.test.ts:26`, `reference-data.test.ts:203`, `create-share.race.test.ts:63`

### Library
- **Better Auth: ไม่เปิด transaction จริงในการตั้งค่านี้** `drizzleAdapter` ไม่ได้ตั้ง `transaction` จึงเป็น `false` และใช้ `createAsIsTransaction` ที่เรียก `fn` ตรงๆ (`@better-auth/core/dist/db/adapter/factory.mjs:18,424-433`)
  - สร้างผู้ใช้ตอน sign-in ครั้งแรก (`oauth2/link-account.mjs:316`): สร้าง `user` แล้วเอา id ไปสร้าง `account` คือต้องอ่านผลก่อนเขียนต่อ แต่ **ไม่ atomic อยู่แล้ววันนี้** รายงานทั้งสองฉบับไม่ได้กล่าวถึง
  - OAuth state (`state.mjs:122,141`): อ่าน ตรวจ แล้วลบ ไม่มี transaction
  - `db.transaction` โดยตรงใน drizzle adapter อยู่ในเส้นทาง `mysql` เท่านั้น ฝั่ง `pg` ของ `consumeOne` / `incrementOne` เป็นคำสั่งเดียว
- **drizzle migrator** (`drizzle-orm/pg-core/dialect.js`, `migrate`): อ่าน migration ล่าสุด**ก่อน**เปิด transaction แล้วใช้ผลนั้นเลือกว่าจะเขียนอะไรข้างใน ไม่ใช่โค้ด runtime · **ยังไม่ได้ยืนยัน**ว่า CLI `drizzle-kit migrate` ใช้เส้นทางนี้

## 4. สิ่งที่อาจรันบน Cloudflare Workers ไม่ได้

ใน repo ไม่มี `wrangler.toml`, `wrangler` หรือ Workers entry และ**ไม่เคยรันบน Workers เลย** ข้อต่อไปนี้มาจากการอ่าน import เท่านั้น

### อยู่ในเส้นทาง production
| ของ | ใช้อะไร | หมายเหตุจากโค้ด |
|---|---|---|
| `pg` | `net`, `tls`, `dns`, `crypto`, `events`, `util`, `stream` และ `fs` / `path` ใน dependency ย่อย | มีทางสำหรับ Workers: `pg/lib/stream.js:41` ใช้ `pg-cloudflare` (`cloudflare:sockets`) |
| `@better-auth/utils/password` | `node:crypto` (`randomBytes`, `scrypt`) | condition `workerd` ชี้ไป `password.node.mjs` และ `create-context.mjs` import แบบ static แม้ปิด email/password |
| `@better-auth/core` async_hooks | `node:async_hooks` (`AsyncLocalStorage`) | ข้อความเตือนของ library เองชี้ไปที่ nodejs compatibility |
| `better-auth/dist/context/init.mjs` | import `@better-auth/kysely-adapter` แบบ static | ไม่พบ static `node:` import ใน adapter นี้ |
| `@upstash/redis` (`upstash-cache.ts:1`) | import ตัว Node (`exports` ชี้ `nodejs.mjs`) | มี entry `cloudflare` แยก และ `nodejs.mjs` เช็ก `process` ก่อนใช้ |
| `process.env` | `auth.ts:37`, `cache-from-env.ts:14`, `client.ts:8` | เป็นค่า default ของพารามิเตอร์ ส่งค่าเข้าแทนได้ |

### ไม่เข้า Workers (ตราบที่ entry ใหม่ไม่ import)
- `dev.ts` (รูปแบบ server ของ Bun), `dev-routes.ts` (Scalar)
- `db/generate-erd.ts` (`node:child_process`, `node:url`), `seed.ts`, `upstash-smoke.ts`, `db/testing/*`, ไฟล์ `*.test.ts`

โค้ดแอปในเส้นทาง `createApp` ไม่พบ `node:` import หรือ `Bun.*` · `crypto.randomUUID()` และ `setTimeout` (`cache-aside.ts:16`) เป็น API มาตรฐาน

## ความเห็น (ยังไม่ได้พิสูจน์ มาจากความรู้ทั่วไป ควรตรวจกับเอกสารปัจจุบัน)

- น่าจะต้องเปิด `nodejs_compat` ไม่ว่าจะเลือก driver ไหน เพราะ Better Auth
- `dev.ts` สร้าง Pool ครั้งเดียวระดับ module ถ้า entry ของ Workers ทำแบบเดียวกัน อาจเจอ error เรื่องใช้ I/O ข้าม request
- บน Workers ค่า `NODE_ENV` ตอนโหลด module อาจว่าง rate limit ของ auth จะปิดเงียบๆ ควรถือว่า 3-2 สำคัญกว่าที่ดูจาก dev
- ที่เก็บแบบ memory แยกต่อ isolate จึงกันไม่ได้จริง ถ้าเปลี่ยนเป็นเก็บในฐาน ต้องมีตาราง `rateLimit` ซึ่งเป็นงาน schema / migration
- ADR-002 บอกว่า Workers ใช้ raw TCP ไม่ได้ ข้อความนี้น่าจะล้าสมัย
- claim ไม่มีการเขียนที่ขึ้นกับผลอ่าน จึงน่าจะไม่ต้องใช้ interactive transaction ในเชิงตรรกะ (`matched_character_id` เป็น `NOT NULL` + FK) แต่ ADR-002 ตั้งใจใช้ interactive transaction

## ยืนยันไม่ได้

- `pg`, Better Auth, Upstash รันบน Workers ได้จริงหรือไม่
- พฤติกรรมของ Neon จริง (driver, TLS, `db:seed`, `db:migrate`)
- header บอก IP หลัง proxy จริง
- เลขบรรทัดใน `node_modules` ใช้ได้กับเวอร์ชันที่ติดตั้งตอนนี้เท่านั้น (`better-auth` 1.7.28)
