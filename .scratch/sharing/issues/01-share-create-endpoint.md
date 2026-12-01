# Ticket S1 — Create share link (POST /share)

**Epic:** 4 — Sharing & Compare
**Feature:** S — Sharing
**Bounded Context:** Sharing (🟡 Supporting) — เป็นเจ้าของตาราง `share_link` และ error body/schema ของ `/share/*` อ่านผลจาก Assessment ผ่าน `src/assessment/public/` เท่านั้น
**น้ำหนัก:** 🟡 Supporting
**Depends on:** ไม่พึ่งใบไหนในด้าน endpoint
**Blocked by:** S0 (`00-sharing-boundary-rule.md`): กฎ dependency-cruiser + canary ต้องเขียวก่อน

## User Story
**As a** เจ้าของผลการทำ test (guest ที่ถือ guest token หรือผู้ใช้ที่ login)
**I want** สร้างลิงก์สาธารณะของผลของฉัน
**So that** ส่งให้คนอื่นเปิดดูผลได้ โดยไม่เปิดเผยตัวตนของฉัน

## API
`POST /share` — proof อย่างใดอย่างหนึ่ง: `X-Guest-Token` หรือ session (guest token ก่อน เหมือน `GET /results/:resultId`)
- body (`required: true` เหมือน `POST /test/submit`): `{ resultId }`
- `201` → `{ shareToken }` (สร้างครั้งแรก)
- `200` → `{ shareToken }` เดิม (ผลนี้มีลิงก์อยู่แล้ว)
- `400 INVALID_RESULT_ID` → ไม่ส่ง `resultId` หรือไม่ใช่ UUID
- `400 AUTH_REQUIRED` → ไม่มีทั้ง `X-Guest-Token` และ session, หรือ `X-Guest-Token` เป็นค่าว่าง (pattern เดิมของ `GET /results/:resultId`)
- `400` (body ไม่ใช่ JSON) → `{ error: { code: "INVALID_RESULT_ID", message: "Request body must be valid JSON" } }` (รูปเดียวกับ `POST /test/submit` ดู "รับตามของเดิม" ข้างล่าง)
- `415` (`Content-Type` ไม่ใช่ JSON) → known gap ปล่อยไว้เหมือน submit
- `404 RESULT_NOT_FOUND` → ส่ง proof มาแต่ไม่ใช่เจ้าของ หรือไม่มีผลนั้น (ตัวเดียวกันทุกกรณี)
- response ไม่มี `shareUrl` เพราะ frontend ประกอบ URL เอง

### รับตามของเดิม: body ไม่ใช่ JSON
`POST /test/submit` ตั้ง `body.required: true` (`server/src/assessment/controllers/submit-test.controllers.ts:31-34`)
- Hono throw `HTTPException(400, "Malformed JSON in request body")` ก่อนถึง hook (`node_modules/hono/dist/validator/validator.js:18`)
- submit ดัก exception นี้ใน `onError` แล้วแปลงเป็น body ของตัวเอง (`submit-test.controllers.ts:64-69`)
- body ที่ submit ตอบจริงคือ `{ error: { code: "INVALID_ANSWERS", message: "Request body must be valid JSON" } }` (`server/src/error-responses.test.ts:39`) เป็น code ของ body ใน route นั้น + ข้อความตายตัว
- S1 ทำแบบเดียวกัน (ล็อกตอน GREEN 2026-12-01): `onError` ของ route แปลง `HTTPException` 400 เป็น `{ error: { code: "INVALID_RESULT_ID", message: "Request body must be valid JSON" } }` (`INVALID_JSON_BODY` ใน `src/sharing/schema/errors.ts`)

### Known gap: `Content-Type` ที่ไม่ใช่ JSON ได้ 415
- `@hono/zod-openapi` 1.6.3 ตอบ `415 Unsupported Media Type` เองก่อนถึง validator (`node_modules/@hono/zod-openapi/dist/index.cjs:119-126`) เหมือน `POST /test/submit`
- ปล่อยไว้ตามเดิม ไม่แก้และไม่มีเทส รอรีวิวข้อ 2

## ข้อตัดสินใจที่ล็อกแล้ว
1. **1 ผล = 1 ลิงก์:** กดแชร์ซ้ำได้ลิงก์เดิม ทำด้วย `UNIQUE(result_id)` + `ON CONFLICT` ไม่ใช่เช็กก่อนแล้วค่อยสร้าง และต้องมี migration ใหม่ต่อจาก `0007` (ล่าสุดคือ `server/drizzle/0007_workable_zombie.sql`)
2. **SharedResultView เป็น Anonymous เสมอ:** ใบนี้เกี่ยวตรงที่ response มีแค่ `shareToken`
4. **Sharing อ่านข้อมูลจาก Assessment ผ่าน `src/assessment/public/` เท่านั้น:**
   - ฟังก์ชันใน public/ ห่อ `isOwner` เดิม (`server/src/assessment/services/get-result.services.ts:41-47`)
   - ห้ามเขียนนิยามเจ้าของผลซ้ำ และไม่ export `isOwner` ตรงๆ
5. **POST /share ตอบเฉพาะ `{ shareToken }`**
6. **shareToken สร้างด้วย `crypto.randomUUID()`:** FK `share_link.result_id` เป็น `ON DELETE RESTRICT`
7. **ไม่ใช้แคชใน Epic นี้:** controller ติด `TODO(security-debt)` เรื่อง rate-limit (OWASP API4) ตามรูปแบบของ submit/claim
9. **รูปแบบ error ร่วมกันของ 3 ใบ:**
   - ไม่มี proof = `400 AUTH_REQUIRED`
   - มี proof แต่ไม่ใช่เจ้าของ หรือไม่มีผล = `404 RESULT_NOT_FOUND` ตัวเดียวกัน
   - `resultId`/`myResultId` ไม่ส่งหรือไม่ใช่ UUID = `400 INVALID_RESULT_ID`
   - `shareToken` ไม่ใช่ UUID = `400 INVALID_SHARE_TOKEN`
   - `shareToken` รูปแบบถูกแต่ไม่มีจริง = `404 SHARE_NOT_FOUND`
10. **ที่อยู่ของสคีมา `share_link`:** อยู่ที่ `src/sharing/repositories/schema.ts`
    - FK ไป `test_result.id` อ้างผ่านตาราง `testResult` ที่ export จาก `src/assessment/public/` ใช้อ้าง FK เท่านั้น Sharing ห้าม query `test_result` เอง
    - เพิ่มไฟล์สคีมาของ Sharing ใน `server/drizzle.config.ts`
11. **กฎ dependency-cruiser ใหม่ (ทำใน S0):** ทุกไฟล์ใน `src/sharing/` (รวม `acl/`) import จาก `src/assessment/` ได้เฉพาะ `src/assessment/public/` ใช้ชื่อกฎ `sharing-to-assessment-only-via-public`
12. **public/ ของใบนี้มี 3 อย่าง** (ชื่อเสนอตอน RED):
    - ฟังก์ชันโหลดผลพร้อมเช็กเจ้าของ: ห่อ `isOwner` เดิม และไม่ใช้ `getResult` เพราะ `getResult` โหลด compatibility และใช้แคช
    - ตัวสร้างฟังก์ชันอ่านตัวตนผู้ถาม: ใช้ logic เดียวกับ `get-result.controllers.ts:68-71`
    - `testResult` สำหรับอ้าง FK เท่านั้น
    - ฟังก์ชันโหลดผลโดยไม่เช็กเจ้าของอยู่ใน S2 ส่วน compat และ goldenPair อยู่ใน S3
13. **Sharing เป็นเจ้าของ error body/schema ของ `/share/*` เอง:**
    - อยู่ที่ไฟล์ `src/sharing/schema/errors.ts`
    - รูป JSON เหมือนของเดิมเป๊ะ: `{ error: { code, message } }`
    - code เดิม: `RESULT_NOT_FOUND`, `AUTH_REQUIRED`, `INVALID_RESULT_ID` code ใหม่: `SHARE_NOT_FOUND`, `INVALID_SHARE_TOKEN`
    - มีเทสตรึงรูปแบบเทียบกับ literal ที่ตกลงกัน
    - ห้าม import ของ assessment/identity เพื่อสิ่งนี้
14. **Sharing ไม่มี type ของ identity:**
    - route factory ของ Sharing รับ "ฟังก์ชันอ่านตัวตนผู้ถาม" ที่ type นิยามใน Sharing เอง
    - `app.ts` เป็นคนต่อสาย ด้วย pattern เดียวกับการฉีด `CachePort` (`server/src/app.ts:17, 30`)
    - ตัวสร้างฟังก์ชันนั้นอยู่ใน `src/assessment/public/` (ข้อ 12)

## Acceptance Criteria
- **AC1 สร้างครั้งแรก**
  - Given ผลที่ยังไม่มีลิงก์
  - When เจ้าของส่ง `resultId` พร้อม proof (`X-Guest-Token` หรือ session) มาที่ `POST /share`
  - Then ได้ `201` + `{ shareToken }` และตาราง `share_link` มี 1 แถวของผลนั้น
- **AC2 กดซ้ำ**
  - Given ผลที่มีลิงก์แล้ว
  - When เจ้าของเรียก `POST /share` ด้วย `resultId` เดิมอีกครั้ง
  - Then ได้ `200` + `shareToken` เดิม และยังมี 1 แถว
- **AC3 กดพร้อมกัน**
  - Given ผลที่ยังไม่มีลิงก์
  - When เจ้าของเรียก `POST /share` 2 ครั้งพร้อมกัน
  - Then ทั้งคู่ได้ `shareToken` เดียวกัน มี 1 แถว และได้ `201` หนึ่งครั้งกับ `200` หนึ่งครั้ง
  - เทสที่ครอบ (อัปเดต 2026-12-01):
    1. **HTTP 2 request พร้อมกัน ×5 รอบ** (`server/src/share-create.test.ts`, describe "AC3")
       - pool ของแอปนับ connection ที่ถูกยืมพร้อมกันได้ ผลคือรอบ 0 มักได้ 1 (pool ยังมี connection เดียว) ส่วนรอบ 1-4 ได้ 2
       - assertion: ค่าสูงสุดต้องเป็น 2
       - สิ่งที่พิสูจน์: 2 request ทำงานซ้อนกันบนคนละ connection
       - สิ่งที่ไม่พิสูจน์: ไม่ได้บังคับให้ INSERT ชนกันขณะอีกตัวยังไม่ commit
    2. **transaction A แบบกำหนดผลได้แน่นอน** (`server/src/sharing/services/create-share.race.test.ts`)
       - connection แยก `BEGIN` + insert `share_link` (token A) ค้างไว้
       - `createShare` จาก pool ของแอปยัง pending หลัง 300ms (ใช้ `Promise.race` กับ timer)
       - `COMMIT` แล้วได้ `{ shareToken: A, created: false }` (กรณี 200) และมี 1 แถว
       - มี try/finally ที่ `ROLLBACK` + ปิด connection เสมอ และ timeout 15s
       - mutation A (ตัด ON CONFLICT) และ B (ตอบ created เสมอ) แดงที่ assertion ผลลัพธ์
  - ข้อจำกัดที่ยังเหลือ:
    - ไม่มีเทสกรณีที่ transaction A **ROLLBACK** (ตัวที่รอควรสร้างแถวใหม่และได้ 201)
    - เทส 2 ไม่ได้ผ่านชั้น HTTP: แปลง `created` → 200 อยู่ใน controller ซึ่งเทส 1 และ AC2 ครอบอยู่
    - เวลา 300ms เป็นแค่ขั้นต่ำที่ยืนยันว่ายังรอ ไม่ใช่การพิสูจน์ว่าจะรอตลอดไป
- **AC4 แชร์ไม่ได้ (มี proof)**
  - Given ผู้ถามส่ง proof มาแล้ว แต่ไม่ใช่เจ้าของผล หรือไม่มีผลนั้น
  - When เรียก `POST /share`
  - Then ได้ `404 RESULT_NOT_FOUND` ที่ body เหมือนกันทุกกรณี และไม่มีแถวใหม่
- **AC5 ผลที่ claim แล้ว**
  - Given ผล guest ที่ถูก claim แล้ว (`guest_token` ถูกล้าง)
  - When เจ้าของเรียก `POST /share` ด้วย session
  - Then แชร์ได้ และลิงก์เดิม (ถ้ามี) ยังใช้ได้ คือได้ token เดิมและแถวเดิม
- **AC6 สคีมาและ migration**
  - Given `src/sharing/repositories/schema.ts` ที่อ้าง FK ผ่าน `testResult` จาก `src/assessment/public/` และ `server/drizzle.config.ts` ที่มีไฟล์สคีมาของ Sharing
  - When รัน drizzle generate
  - Then migration ใหม่ (ลำดับถัดจาก `0007`) สร้างแค่ตาราง `share_link` ดังนี้:
    - `id` uuid PK
    - `result_id` uuid NOT NULL UNIQUE, FK ไป `test_result.id` แบบ `ON DELETE RESTRICT`
    - `token` uuid NOT NULL UNIQUE
    - `created_at` timestamptz NOT NULL default now
  - และโค้ดของ Sharing ไม่ query `test_result` เอง
- **AC7 ย้ายไป S0** (`00-sharing-boundary-rule.md`): กฎ dependency-cruiser + canary (ก)(ข)(ค)
- **AC8 shape ของ response และ security-debt**
  - Given response `201`/`200` ของ `POST /share`
  - Then มีแค่ `shareToken` ไม่มี `user_id` และ `guest_token`
  - และ controller ติด `TODO(security-debt)` เรื่อง rate-limit
- **AC9 input ผิดและ error body**
  - Given `resultId` ไม่ส่งหรือไม่ใช่ UUID
  - Then ได้ `400 INVALID_RESULT_ID`
  - Given ไม่มีทั้ง `X-Guest-Token` และ session (หรือ `X-Guest-Token` ว่าง หรือ session cookie ใช้ไม่ได้)
  - Then ได้ `400 AUTH_REQUIRED`
  - Given `X-Guest-Token` ว่าง และ `resultId` ผิดพร้อมกัน
  - Then ได้ `400 AUTH_REQUIRED` เป็นพฤติกรรมที่ตั้งใจ เพราะ zod-openapi ตรวจ header ก่อน body (ล็อกด้วยเทส)
  - Given body ไม่ใช่ JSON
  - Then ได้ `400 { error: { code: "INVALID_RESULT_ID", message: "Request body must be valid JSON" } }` (ล็อกด้วยเทส)
  - ทุกกรณีไม่มีแถวใหม่
  - error body ทุกตัวของ `/share/*` ตรงกับ literal ที่ตกลงในข้อตัดสินใจ 13
- **AC10 public/ ของใบนี้**
  - Given `src/assessment/public/` ตามข้อตัดสินใจ 12
  - Then public/ export ตรงตามรายการ ไม่มีของเกิน
  - Then ฟังก์ชันโหลดผลพร้อมเช็กเจ้าของห่อ `isOwner` เดิม ไม่เขียนนิยามเจ้าของซ้ำ และไม่เรียก `getResult`
  - Then ตัวสร้างฟังก์ชันอ่านตัวตนผู้ถามใช้ logic เดียวกับ `get-result.controllers.ts:68-71` (guest token ก่อน แล้วค่อย session และไม่มี fallback)
  - Then Sharing ได้ฟังก์ชันนี้จากการฉีดใน `app.ts` โดยไม่ import `src/identity/`

## Backend Layer Breakdown
- Migration: `share_link` (ลำดับถัดจาก `0007`) จาก `src/sharing/repositories/schema.ts`
- Assessment public (`src/assessment/public/`): ของ 3 อย่างตามข้อตัดสินใจ 12
- dependency-cruiser: ไม่อยู่ในใบนี้ ทำใน S0 แล้ว
- Sharing schema:
  - `src/sharing/schema/errors.ts` (body + Zod response schema)
  - schema ของ request/response
- Sharing repository: get-or-create ตาม "ผลจากการอ่านโค้ด (ก)"
- Sharing service: เช็กเจ้าของผ่าน public/ ก่อน แล้วค่อยสร้างหรือคืนลิงก์
- Route: `POST /share` + Zod schema (body, header) + `TODO(security-debt)` วางเหนือ `return routes.openapi(` เหมือน `claim-result.controllers.ts:64`
- `app.ts`: ต่อสายฟังก์ชันอ่านตัวตนผู้ถามเข้า route factory ของ Sharing
- `src/db/testing/test-database.ts`: `clearTestData` ต้องลบ `share_link` ก่อน `test_result` เพราะ FK RESTRICT ทำให้ลบผลที่มีลิงก์ไม่ได้

รูปแบบ TODO ให้ตรงกับของเดิม:
```ts
// TODO(security-debt): OWASP API4 — ยังไม่มี rate limit ของ POST /share (ทำพร้อม Cloudflare Rate Limiting ของ submit ก่อน deploy จริง)
```

## ผลจากการอ่านโค้ด (ก): get-or-create
- **SQL ที่ Drizzle 0.45 สร้างจริง** (ได้จาก `.toSQL()` โดยไม่ต่อ DB):
  - insert: `insert into "share_link" ("id", "result_id", "token", "created_at") values (default, $1, $2, default) on conflict ("result_id") do nothing returning "token"`
  - select: `select "token" from "share_link" where "share_link"."result_id" = $1`
- **วิธีแยก 201/200:**
  - insert ที่ได้ 1 แถวคืนมาแปลว่าสร้างใหม่ ตอบ `201`
  - insert ที่ได้ 0 แถวแปลว่าชน (`DO NOTHING` ไม่คืนแถว) จึง select token เดิมแล้วตอบ `200`
- **ตอนกดพร้อมกัน:** สองคำสั่ง autocommit ระดับ READ COMMITTED
  - ถ้าอีก transaction insert `result_id` เดียวกันไว้แต่ยังไม่ commit, Postgres จะรอผลของ transaction นั้นก่อน (speculative insertion) เมื่อ commit แล้วจะ `DO NOTHING`
  - select ที่ตามมาเป็น statement ใหม่ จึงเห็นแถวที่ commit แล้ว
  - ข้อนี้มาจากเอกสาร Postgres เรื่อง `INSERT ... ON CONFLICT` ยังไม่ได้ทดลองกับ DB
- **ทางเลือกที่ไม่ใช้:** `on conflict ("result_id") do update set "result_id" = $3 returning "token"` ได้แถวคืนทุกครั้ง แต่แยก 201/200 ไม่ได้ถ้าไม่ใช้ `xmax`

## OWASP
| ข้อ | ความเสี่ยง | ครอบด้วย |
|---|---|---|
| API1 BOLA | แชร์ผลของคนอื่น | AC4: นิยามเจ้าของมีที่เดียว (`isOwner` ผ่าน public/) และ 404 เหมือนกันทุกกรณี |
| API3 | response รั่ว `user_id`/`guest_token` | AC8: response มีแค่ `{ shareToken }` |
| API4 | แถวบวมจากการกดซ้ำหรือกดพร้อมกัน | AC1-3: `UNIQUE(result_id)` + `ON CONFLICT` |
| API4 | ไม่มี rate-limit | หนี้ตาม SD-1 (backlog Epic 5): `TODO(security-debt)` ใน controller |

## แผนเทส RED (เขียนก่อนโค้ด)
- `server/src/share-create.test.ts`: เทส HTTP ของ AC1-5, AC8, AC9 และ OpenAPI
  - อยู่นอก `src/sharing/` เพราะต้องใช้ identity (fake-google) ในการ sign in และกฎ `sharing-not-to-identity` จับไฟล์เทสด้วย
- `server/src/sharing/repositories/schema.test.ts`: AC6
- `server/src/sharing/schema/errors.test.ts`: AC9 (literal)
- `server/src/assessment/public/public.test.ts`: AC10
- `server/src/dependency-rules.test.ts`: ย้ายไป S0

## ไฟล์ของ S1 (ไม่รวม `.dependency-cruiser.cjs` และ `dependency-rules.test.ts` ซึ่งเป็นของ S0)
- สร้างใหม่:
  - `server/src/sharing/repositories/schema.ts`
  - repository, service และ controller ของ `POST /share` ใน `server/src/sharing/`
- แก้ stub ให้เป็นของจริง:
  - `server/src/sharing/schema/errors.ts`
  - `server/src/assessment/public/index.ts`
- แก้:
  - `server/drizzle.config.ts`
  - `server/src/app.ts`
  - `server/src/db/testing/test-database.ts` (`clearTestData` ลบ `share_link` ก่อน `test_result`)
- generate: `server/drizzle/0008_*.sql` + `server/drizzle/meta/` (ต้องได้รับอนุญาตให้รัน drizzle generate ก่อน)
- เทส RED (เขียนแล้ว):
  - `server/src/share-create.test.ts`
  - `server/src/sharing/repositories/schema.test.ts`
  - `server/src/sharing/schema/errors.test.ts`
  - `server/src/assessment/public/public.test.ts`

## นอกขอบเขต
- GET /share/:shareToken (S2) และ compare (S3)
- แคช
- rate-limit จริง (ติดแค่ TODO)
- `shareUrl` ใน response
- ลบหรือเพิกถอนลิงก์ และวันหมดอายุของลิงก์
- งาน Frontend
- `server/src/db/generate-erd.ts`: เพิ่ม `share_link` ใน ERD เป็นงานตอนปิด Epic ไม่ทำในใบนี้
- สกัดฟังก์ชันอ่านตัวตนผู้ถามให้ `get-result` controller ใช้ร่วม: เสนอได้ แต่ไม่แก้ของเดิมในใบนี้

## ให้ยืนยันกับโค้ดจริงตอน RED/GREEN
ข้อที่เคยค้างในหัวข้อนี้ได้ข้อสรุปแล้วทั้งหมดตอน GREEN 2026-12-01:
- **ชื่อใน public/:** ใช้ `findOwnedResult`, `createViewerReader`, `testResult`
- **ค่า security ใน OpenAPI:** Sharing เขียน `[{}, { sessionCookie: [] }]` เองใน `src/sharing/schema/create-share.schema.ts` และเทส OpenAPI เทียบกับ `/results/{resultId}`
- **body ไม่ใช่ JSON และลำดับ validation:** ล็อกใน AC9
- **`Content-Type` ไม่ใช่ JSON:** เป็น known gap (ดูหัวข้อ API)
- **ลำดับ validation ของ S1:** header ก่อน body (`index.cjs:96-111`, `:127-138`) ส่วน GET /results ตรวจ param ก่อน header (`error-responses.test.ts:126-131`)

## เกณฑ์เสร็จ
- `cd server && bun run verify` เขียว (check → typecheck → lint:deps → test)
- เทส RED ข้างบนทั้งหมดเขียว และเทสเดิมทั้งหมดยังเขียว
- migration ใหม่อยู่ใน `server/drizzle/` และ `global-setup.ts` migrate ฐาน test ได้

## โน้ต
- `test_result` เป็นของ Assessment ส่วน `share_link` เป็นของ Sharing
- `ON DELETE RESTRICT` ทำให้ผลที่มีลิงก์ถูกลบไม่ได้โดยไม่ตั้งใจ ซึ่งสอดคล้องกับ `test_result.user_id` (`schema.ts:50-56`)
