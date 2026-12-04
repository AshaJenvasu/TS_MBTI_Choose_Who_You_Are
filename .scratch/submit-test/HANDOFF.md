# HANDOFF — Feature: ทำ Test แล้วได้ผลลัพธ์ (POST /test/submit)

Tickets อยู่ที่ `.scratch/submit-test/issues/`

## Session 2026-11-24

### สถานะ ticket
| Ticket | สถานะ | หมายเหตุ |
| --- | --- | --- |
| 01-seed-mbti-reference-data | ✅ เสร็จ (ยังไม่ commit) | tech lead อนุมัติแล้ว |
| 02-submit-test-endpoint | ⏳ ยังไม่เริ่ม | รอคำสั่งจากผู้ใช้ |

### Ticket 1 — ที่ทำเสร็จ
- Scaffold backend ที่ `server/` (เดิมสร้างที่ `apps/api/` แล้วผู้ใช้ย้ายเป็น `server/`): Hono + Drizzle + Vitest, package manager = bun
- Schema 3 ตาราง (`server/src/assessment/db/schema.ts`):
  - `mbti_type_info` (PK `type_code`, `golden_pair_type` FK self-ref + CHECK ไม่ชี้ตัวเอง)
  - `character` (id identity, `mbti_type` FK + unique, name/house/image_url/description NOT NULL)
  - `mbti_type_compatibility` (junction, PK `(type_code, other_type, kind)`, enum `compatible|challenging`, CHECK ไม่ชี้ตัวเอง)
- Migration: `server/drizzle/0000_aberrant_ben_grimm.sql`
- Seed: `server/src/assessment/db/seed-data.ts` (ข้อมูล) + `seed.ts` (รัน insert, idempotent ด้วย `onConflictDoNothing`)
  - 16 type, 16 character (placeholder), 96 แถว compatibility (32 compatible + 64 challenging, เก็บทั้ง 2 ทิศทาง)
- Test: `server/src/assessment/db/reference-data.test.ts` — **12 tests เขียวทั้งหมด**, `tsc --noEmit` ผ่าน
  - RED ก่อนมี migration: 9/9 แดง (`relation "mbti_type_info" does not exist`)
  - GREEN หลัง migrate + seed, REFACTOR แยก seed-data แล้วยังเขียว
  - หลัง tech lead review เพิ่ม test 3 ข้อ (96 แถวเป๊ะ, ตัวอย่างสมมาตร, golden pair ไม่ซ้ำใน junction) ตรวจแล้วว่าแดงจริงเมื่อข้อมูลผิด

### การตัดสินใจ (อนุมัติโดย tech lead)
- Compatible/challenging แยกเป็นตาราง junction `mbti_type_compatibility` (ไม่ใช้ `text[]`) และ seed ทั้ง 2 ทิศทาง
- Golden pair / compatible / challenging ใช้ logic placeholder ชั่วคราว (มี `TODO` ใน `seed-data.ts`) รอ content design จริง
  - golden pair = สลับตัวอักษรตัวแรกกับตัวสุดท้าย
  - compatible = ตัวอักษรกลาง 2 ตัวเหมือนกัน (ไม่รวมตัวเอง/golden pair)
  - challenging = ตัวอักษรกลาง 2 ตัวต่างกันทั้งคู่
  - golden pair ไม่ถูกใส่ซ้ำใน junction
- `image_url`/`house` เป็น NOT NULL + ค่า placeholder
- CHECK constraint กันชี้ตัวเอง เก็บไว้
- Test DB = Postgres ใน Docker (`server/docker-compose.yml`, port **5433**), test query ผ่าน `pg` ตรงๆ หลัง migrate + seed

### วิธีรัน (จาก `server/`)
- `bun run db:up` เปิด Postgres
- `bun run db:setup` migrate + seed
- `bun run test` รัน test
- `bunx drizzle-kit studio` ดูข้อมูลใน Drizzle Studio

### ขั้นต่อไป
1. ผู้ใช้ commit งาน Ticket 1 (โฟลเดอร์ `server/` ยัง untracked)
2. เริ่ม Ticket 2: `POST /test/submit` (ต้องการ Ticket 1 แล้ว ซึ่งพร้อม) — ผู้ใช้สั่งว่ายังไม่ให้เริ่มจนกว่าจะสั่ง
3. สิ่งที่ Ticket 2 ต้องตัดสินใจ/ยืนยันก่อน: API surface ที่ตกลงไว้ (response shape), วิธีสุ่ม `guest_token`, วิธีเช็ค auth (Better Auth ยังไม่ได้ตั้งค่า), rate-limit 10 req/min ต่อ IP บน Workers

### จุดที่ยังเปิดอยู่
- `.claude/CLAUDE.md` → `CURRENT FEATURE` ชี้ feature นี้อยู่แล้ว ไม่ต้องแก้
- Neon (production) ยังไม่ได้ตั้งค่า, driver ของ Workers (Neon HTTP) ยังไม่ได้ใช้ — ตอนนี้ใช้ `pg` กับ Docker เฉพาะ dev/test (2026-12-04: เรื่อง driver เปลี่ยนแล้ว ดู `docs/adr/002-tech-stack.md`)

---

## Session 2026-11-24 (ต่อ) — Ticket 2: POST /test/submit

### สถานะ ticket
| Ticket | สถานะ | หมายเหตุ |
| --- | --- | --- |
| 01-seed-mbti-reference-data | ✅ เสร็จ | commit แล้ว |
| 02-submit-test-endpoint | ✅ เสร็จ (ยังไม่ commit, รอรีวิว) | 34 tests เขียว + 1 todo (AC2), `tsc --noEmit` ผ่าน |

### Ticket 2 — ที่ทำเสร็จ
- Migration `server/drizzle/0001_famous_pestilence.sql`: ตาราง `test_result` (id uuid, user_id text nullable ไม่มี FK, guest_token uuid nullable unique, mbti_type FK, matched_character_id FK, created_at timestamptz) + CHECK `user_id IS NOT NULL OR guest_token IS NOT NULL`
- `server/src/assessment/scoring.ts`: `calculateMbtiType` (pure, deterministic)
- `server/src/assessment/submit-test.service.ts`: `submitTest(db, answers, guestToken)` join `mbti_type_info` + `character` แล้ว insert `test_result`
- `server/src/assessment/submit-test.route.ts`: `createRoute` ของ `@hono/zod-openapi` + Zod validation (answers ครบ 20 ข้อ, int 1-5)
- `server/src/app.ts` (`createApp(db)`), `server/src/db/client.ts` (`createDb`), `server/src/generate-openapi.ts` → สร้าง `server/openapi.yaml` ด้วย `bun run openapi:generate`
- Test: `scoring.test.ts` (6) + `submit-test.route.test.ts` (AC1, AC3, AC4, OpenAPI) ใช้ Postgres จริงใน Docker
- RED: 2 test file แดง (`Cannot find module './scoring'` / `'../app'`) → GREEN → REFACTOR (แชร์ `OPENAPI_CONFIG`, เพิ่ม `minItems/maxItems` ใน spec)

### การตัดสินใจ (tech lead อนุมัติ)
- Response: `{ resultId, guestToken, mbtiType, character{name,house,imageUrl,description}, goldenPairType }`
- `guest_token` ใช้ `crypto.randomUUID()`
- Auth: ทุก request เป็น guest เสมอ (`user_id = null`) ไม่มี branch เช็ค login — AC2 ถูกเลื่อนไป Epic 2 (เหลือเป็น `describe.skip` + `it.todo` ใน test)
- Rate limiting: ยังไม่ทำ ดู Known gap ด้านล่าง

### ⚠️ Known gap (security-debt) — ต้องกลับมาทำก่อน production
- **OWASP API4 Unrestricted Resource Consumption:** `POST /test/submit` เปิดให้ guest เรียกได้โดยไม่ต้อง auth และยังไม่มี rate limit
- ต้องเพิ่ม Cloudflare Rate Limiting binding (ticket ระบุตัวอย่าง 10 req/min ต่อ IP) ก่อน deploy จริง
- ยอมรับความเสี่ยงชั่วคราวเพราะ scale เล็ก (~1,000 users) และยังไม่มี `wrangler.toml`/Workers deploy config
- มี comment `TODO(security-debt)` เหนือ route handler ใน `submit-test.route.ts`

### สิ่งที่ผมตัดสินใจเอง (รอ tech lead ยืนยัน)
- Scoring เป็น placeholder: Q1-5 E/I, Q6-10 S/N, Q11-15 T/F, Q16-20 J/P, ผลรวมต่อหมวด > 15 เลือกตัวอักษรแรก (E/S/T/J), เท่ากับ 15 (เสมอ) เลือกตัวที่สอง (I/N/F/P) — แทนด้วย mapping จริงเมื่อมีคำถามจริง
- Success status = **201**, error body = `{ "error": "INVALID_ANSWERS" }`
- JSON ที่ parse ไม่ได้ก็ตอบ 400 `INVALID_ANSWERS` เหมือนกัน

### ขั้นต่อไป
1. รีวิว Ticket 2 แล้ว commit (`server/` มีไฟล์ใหม่ + แก้ `schema.ts`, `package.json`, `bun.lock`)
2. ยังไม่เริ่ม Ticket 3 จนกว่าผู้ใช้สั่ง
3. ก่อน production: ทำ rate limiting (Known gap ข้างบน), ตั้ง Workers entry + `wrangler.toml`, ใช้ Neon HTTP driver แทน `pg` (2026-12-04: แผน driver นี้ยกเลิกแล้ว ดู `docs/adr/002-tech-stack.md`)

---

## Session 2026-11-24 (ต่อ) — Restructure `server/` ตาม ADR-004

### ที่ทำ
ย้ายโครงสร้างโฟลเดอร์ของ `server/` เป็น Screaming Architecture + Package by Feature (top-level = Bounded Context, layer ซ้อนข้างใน) **ไม่แตะ business logic** (เปลี่ยนแค่ตำแหน่งไฟล์/ชื่อไฟล์/import path) เหตุผลสั้นๆ: รักษาขอบเขต DDD Bounded Context และ naming convention เดิมที่ผู้ใช้คุ้น รายละเอียดอยู่ใน `docs/adr/004-project-folder-structure.md`

| เดิม (`server/src/assessment/`) | ใหม่ |
| --- | --- |
| `submit-test.route.ts` (+ `.test.ts`) | `controllers/submit-test.controllers.ts` (+ `.test.ts`) |
| `scoring.ts` (+ `.test.ts`) | `services/scoring.ts` (+ `.test.ts`) |
| `submit-test.service.ts` | `services/submit-test.services.ts` |
| `db/schema.ts` (Drizzle) | `repositories/schema.ts` |
| `db/seed.ts`, `db/seed-data.ts`, `db/reference-data.test.ts` | `repositories/` |
| Zod schema ที่อยู่ใน controller | `schema/submit-test.schema.ts` (ดึงออกมาใหม่) |
| Drizzle query ที่อยู่ใน `submit-test.service.ts` | `repositories/submit-test.repository.ts` (ดึงออกมาใหม่) |

- Repository มี 2 function: `findCharacterAndGoldenPairByMbtiType` (join เดียวเหมือนเดิม ไม่แยกเป็น 2 query เพื่อไม่เปลี่ยนพฤติกรรม) และ `insertTestResult`
- `services/submit-test.services.ts` ไม่ import Drizzle แล้ว เรียกผ่าน repository เท่านั้น (logic scoring/throw/สร้าง response เหมือนเดิม)

- ไม่ได้ย้าย: `src/app.ts`, `src/db/client.ts`, `src/generate-openapi.ts`, `openapi.yaml`, `drizzle/`
- แก้ config ตาม path ใหม่: `drizzle.config.ts` (schema path), `package.json` (script `db:seed`), import ใน `app.ts` และไฟล์ที่ย้าย
- หมายเหตุ: `schema/` (Zod) กับ `repositories/schema.ts` (Drizzle) ชื่อซ้ำแต่คนละความหมาย

### ผลตรวจหลังย้าย
- test 34 ข้อเขียว + 1 todo (เท่าเดิมก่อนย้าย และเท่าเดิมหลังแยก repository), `tsc --noEmit` ผ่าน
- `openapi.yaml` regenerate แล้วเหมือนเดิมทุกบรรทัด
- `drizzle-kit generate` ได้ "No schema changes" (migration ไม่ต้องเพิ่ม)
- `db:seed` รันจาก path ใหม่ได้

### ขั้นต่อไป
1. รีวิวผล restructure แล้ว commit (ยังไม่ commit: ทั้ง Ticket 2 และ restructure อยู่ใน working tree)
2. ยังไม่เริ่ม Ticket 3 จนกว่าผู้ใช้สั่ง

---

## Session 2026-11-24 (ต่อ) — Revision ของ Ticket 2: Likert-weighted scoring

### ที่ทำ
เปลี่ยน scoring ของ `POST /test/submit` จาก binary-count (20 ข้อ, 5 ข้อต่อ axis, เทียบค่ากลาง 15) เป็น **Likert-weighted + reverse-scored items (24 ข้อ)** เหตุผล: ผลละเอียด/สมจริงกว่า และการมีข้อ pole ตรงข้ามผสมกันทำให้ตอบ "เห็นด้วยทุกข้อ" หักล้างกันเอง (ลด response bias) รายละเอียดอยู่ใน `docs/adr/005-test-scoring-methodology.md`

- `services/question-bank.ts` (ใหม่): `QUESTIONS` 24 ข้อ id 1-24 คงที่ (1-6 EI, 7-12 SN, 13-18 TF, 19-24 JP) แต่ละ axis 3 ข้อต่อ pole สลับกัน ข้อความเป็น placeholder
- `services/scoring.ts` (เขียนใหม่): Likert 1-5 → weight −2..+2, บวกเข้าฝั่ง pole ของคำถาม, ผลต่างต่อ axis > 0 ได้ตัวแรก, < 0 ได้ตัวที่สอง, **เสมอ (0) → E/S/T/J** (มี comment อธิบายในโค้ด) response shape เดิม ไม่เพิ่ม percentage
- `schema/submit-test.schema.ts`: `answers` เป็น `{ questionId, value 1-5 }[]` บังคับ 24 รายการ questionId ครบ ไม่ซ้ำ ไม่ขาด (`superRefine`) และ `minItems/maxItems` ใน OpenAPI
- `controllers/submit-test.controllers.ts`: error เป็น `{ "error": { "code": "INVALID_ANSWERS", "message": "..." } }`, success ตอบ **200**
- `services/submit-test.services.ts`: รับ `Answer[]` แทน `number[]`
- `server/openapi.yaml` regenerate แล้ว สะท้อน schema ใหม่

### จำนวน test
- ก่อนแก้: 34 passed + 1 todo (รวม 35)
- หลังแก้: **61 passed + 1 todo (รวม 62)**, `tsc --noEmit` ผ่าน
  - `repositories/reference-data.test.ts` 12 (เท่าเดิม), `question-bank.test.ts` 5 (ใหม่), `scoring.test.ts` 19 (เขียนใหม่: weight 5 ระดับ, reverse-scored, tie, ชุด 24 ข้อคำนวณมือ 3 ชุด, purity), `submit-test.controllers.test.ts` 25 (AC1/AC3/AC4/OpenAPI)
- RED: ก่อนมีโค้ด 3 suite แดงเพราะไม่มี `./question-bank`; หลังเพิ่มแค่ question-bank แดง 42 test จริงตาม behavior ก่อนเขียวทั้งหมด

### สิ่งที่เปลี่ยนจาก contract เดิมของ Ticket 2 (ตามที่ผู้ใช้สั่งใน ticket นี้)
- Success status: 201 → **200**
- Error body: `{ "error": "INVALID_ANSWERS" }` → `{ "error": { "code", "message" } }`
- Request `answers`: `number[]` (20) → `{ questionId, value }[]` (24)
- section ก่อนหน้านี้ที่เขียนว่า 201/error shape เดิม คือประวัติ ณ ตอนนั้น ไม่ได้แก้

### ขั้นต่อไป
1. รีวิวแล้ว commit เอง (ยังไม่ได้ commit การแก้ครั้งนี้)
2. ยังไม่เริ่ม GET /results/:resultId, GET /results (ticket ถัดไป)
3. Known gap เดิมยังอยู่: rate limiting (OWASP API4) ก่อน production

### Follow-up fix (ต่อท้าย section Revision ด้านบน)
สิ่งที่แก้เพิ่ม (ข้อความด้านบนที่เขียนว่า 200 และสัดส่วน 3:3 คือประวัติ ณ ตอนนั้น ถูกแทนที่ด้วยรายการนี้):
1. Success status กลับเป็น **201** (controller + test + `openapi.yaml` regenerate แล้ว)
2. Audit error shape ทั้ง `src/assessment/`: ไม่พบ flat string `{ error: "XXX" }` เหลือ — ใช้ nested `{ error: { code, message } }` ทั้งหมด (ผ่าน `invalidAnswers()` ใน controller จุดเดียวใช้ 2 ที่ + `InvalidAnswersResponse` ใน schema) ข้อสังเกต: 500 ยังตอบ text ธรรมดา `Internal Server Error` (ยังไม่ได้กำหนด shape)
3. `question-bank.ts` เปลี่ยนเป็น **4:2 ต่อ axis** (ตำแหน่ง 1,3,4,6 = ตัวอักษรหลัก E/S/T/J; ตำแหน่ง 2,5 = ตัวอักษรรอง I/N/F/P) id 1-24 คงเดิม
   - ตอบ 5 ทุกข้อ → net +4 ทุก axis → ESTJ, ตอบ 1 ทุกข้อ → net −4 ทุก axis → INFP (ไม่เสมอแล้ว), ตอบ 3 ทุกข้อ → net 0 → fallback ESTJ (ตั้งใจ)
   - หมายเหตุ: ตอบ 1 ทุกข้อ ฝั่งที่ชนะคือตัวอักษรรอง (I/N/F/P) ไม่ใช่ฝั่ง 4 ข้อ เพราะน้ำหนักรวมของฝั่ง 4 ข้อติดลบมากกว่า
4. `scoring.ts` เพิ่ม `scoreAxes()` (single pass, export สำหรับ test เช็ค net ต่อ axis) แล้วให้ `calculateMbtiType` เรียกใช้
5. Test: คำนวณมือใหม่ทั้งหมดสำหรับ 3 ชุดเดิม ผลเปลี่ยนเป็น ENFP / ISTJ / ESTJ (ชุด 2-3 เสมอ 3 axis เพราะตัวเลขเดิมไม่เหมาะกับ layout ใหม่) จึงเพิ่มชุดใหม่ที่ตัดสินได้ทุก axis อีก 2 ชุด (ISFP, ENTJ) พร้อม assert net ต่อ axis เพิ่ม test 5/1/3 ทุกข้อ และ test สัดส่วน 4:2 ของ question bank
6. ADR-005 แก้แล้ว: ลบ known limitation เดิม, เขียนว่า 4:2 แก้ all-agree/all-disagree, all-neutral fallback เป็นพฤติกรรมที่ตั้งใจ
7. เช็คโครงสร้างข้อมูลย้อนหลัง: lookup คำถามใช้ `Map<id, Question>` (ทำไว้แล้ว), validate id ครบ/ไม่ซ้ำใช้ `Set` + loop เดียว (ทำไว้แล้ว), รวมคะแนนทุก axis ใน loop เดียว (ทำไว้แล้ว) — ไม่ต้องแก้

ผล: test **64 passed + 1 todo (รวม 65)** (ก่อนหน้า 61 + 1 todo), `tsc --noEmit` ผ่าน ยังไม่ได้ commit

### Fix 2 จุดสุดท้ายก่อนปิด Ticket 2 (ต่อท้าย section Follow-up fix)
- Response 500 ทั้งแอปเป็น `{ "error": { "code": "INTERNAL_SERVER_ERROR", "message": "An unexpected error occurred" } }` แล้ว (เดิมเป็น text `Internal Server Error`)
  - `server/src/errors.ts` (ใหม่): `globalErrorHandler` — HTTPException คง response เดิม, error อื่น log ฝั่ง server แล้วตอบ JSON 500 โดยไม่ส่ง message จริงให้ client
  - `server/src/app.ts`: `app.onError(globalErrorHandler)` ครอบทุก route
  - `submit-test.controllers.ts`: router มี `onError` ของตัวเอง (map JSON พัง → 400 `INVALID_ANSWERS`) ที่เหลือส่งต่อให้ `globalErrorHandler` เพราะ Hono ส่ง error ของ sub-app ไปที่ handler ของ sub-app ก่อน
  - `server/src/app.test.ts` (ใหม่, 4 test): DB ที่ throw ตอน submit → 500 nested JSON ไม่หลุด error จริง, route อื่น (sync throw), async rejection, และ validation ยังเป็น 400 ไม่ใช่ 500
  - RED ก่อนแก้: 3 test แดง (`text/plain` / ไม่ใช่ JSON)
- ผลสุดท้าย: test **68 passed + 1 todo (รวม 69)** ใน 5 test files, `tsc --noEmit` exit code 0 — ยังไม่ได้ commit
- ยังไม่ได้ทำ: ใส่ response 500 ใน OpenAPI spec ของ `POST /test/submit`
- (อัปเดตต่อ) ใส่ response 500 ใน OpenAPI แล้ว: schema กลาง `InternalServerErrorResponse` อยู่ใน `server/src/errors.ts` (route อื่นใช้ใน `responses[500]` ได้) และ `POST /test/submit` อ้างถึงแล้ว; `openapi.yaml` diff มีแค่ schema ใหม่ + response `"500"` ไม่มี behavior เปลี่ยน; test **69 passed + 1 todo (รวม 70)**, `tsc --noEmit` exit code 0 — ข้อ "ยังไม่ได้ทำ" ด้านบนจึงเสร็จแล้ว

## UPDATE 1 ธ.ค. 2026
- บรรทัด 67 และ 82 อ้าง `server/src/assessment/submit-test.route.ts` ซึ่งไม่มีแล้ว ไฟล์ถูกย้ายตาม ADR-004 (ตารางที่บรรทัด 103)
- route + `TODO(security-debt)` ตอนนี้อยู่ที่ `server/src/assessment/controllers/submit-test.controllers.ts`
- known gap: `Content-Type` ที่ไม่ใช่ JSON ได้ 415 จาก @hono/zod-openapi (ไม่อยู่ในรูป error กลาง) เหมือน POST /share ดู ADR-006
