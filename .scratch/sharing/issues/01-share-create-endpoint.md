# Ticket S1 — Create share link (POST /share)

**Epic:** 4 — Sharing & Compare
**Feature:** S — Sharing
**Bounded Context:** Sharing (🟡 Supporting) — เป็นเจ้าของตาราง `share_link` อ่านผลจาก Assessment ผ่าน `src/assessment/public/` เท่านั้น
**น้ำหนัก:** 🟡 Supporting
**Depends on:** ไม่พึ่งใบไหน (ใบแรกของ Epic)

## User Story
**As a** เจ้าของผลการทำ test (guest ที่ถือ guest token หรือผู้ใช้ที่ login)
**I want** สร้างลิงก์สาธารณะของผลของฉัน
**So that** ส่งให้คนอื่นเปิดดูผลได้ โดยไม่เปิดเผยตัวตนของฉัน

## API
`POST /share` — proof อย่างใดอย่างหนึ่ง: `X-Guest-Token` หรือ session (guest token ก่อน เหมือน `GET /results/:resultId`)
- body: `{ resultId }`
- `201` → `{ shareToken }` (สร้างครั้งแรก)
- `200` → `{ shareToken }` เดิม (ผลนี้มีลิงก์อยู่แล้ว)
- `400 INVALID_RESULT_ID` → ไม่ส่ง `resultId` หรือไม่ใช่ UUID (hook/body เดิมของ `result-errors.ts`)
- `400 AUTH_REQUIRED` → ไม่มีทั้ง `X-Guest-Token` และ session (pattern เดิมของ `get-result.controllers.ts:71`)
- `404 RESULT_NOT_FOUND` → ส่ง proof มาแต่ไม่ใช่เจ้าของ หรือไม่มีผลนั้น (ตัวเดียวกันทุกกรณี)
- response ไม่มี `shareUrl` เพราะ frontend ประกอบ URL เอง

## ข้อตัดสินใจที่ล็อกแล้ว
1. **1 ผล = 1 ลิงก์:** กดแชร์ซ้ำได้ลิงก์เดิม ทำด้วย `UNIQUE(result_id)` + `ON CONFLICT` ไม่ใช่เช็กก่อนแล้วค่อยสร้าง ต้องมี migration ใหม่ต่อจาก `0007` (ล่าสุดคือ `server/drizzle/0007_workable_zombie.sql`)
2. **SharedResultView เป็น Anonymous เสมอ:** ไม่แสดงชื่อหรือข้อมูลส่วนตัว และไม่มีฟิลด์ชื่อเลย ใบนี้เกี่ยวตรงที่ response มีแค่ `shareToken`
4. **Sharing อ่านข้อมูลจาก Assessment ผ่าน `src/assessment/public/` เท่านั้น:**
   - สร้าง public/ ในใบนี้ ไม่แยกเป็น ticket
   - ฟังก์ชันใน public/ ห่อ `isOwner` เดิม (`server/src/assessment/services/get-result.services.ts:41-47`)
   - ห้ามเขียนนิยามเจ้าของผลซ้ำ และไม่ export `isOwner` ตรงๆ
5. **POST /share ตอบเฉพาะ `{ shareToken }`:** ไม่มี `shareUrl`
6. **shareToken สร้างด้วย `crypto.randomUUID()`:** FK `share_link.result_id` เป็น `ON DELETE RESTRICT`
7. **ไม่ใช้แคชใน Epic นี้:** controller ติด `TODO(security-debt)` เรื่อง rate-limit (OWASP API4) ตามรูปแบบของ submit/claim
9. **รูปแบบ error ใช้ร่วมกันทั้ง 3 ใบ:**
   - ไม่มี proof เลย = `400 AUTH_REQUIRED`
   - มี proof แต่ไม่ใช่เจ้าของ หรือไม่มีผลนั้น = `404 RESULT_NOT_FOUND` ตัวเดียวกัน
   - `resultId`/`myResultId` ไม่ส่งหรือไม่ใช่ UUID = `400 INVALID_RESULT_ID` (hook/body เดิมของ `result-errors.ts`)
   - `shareToken` ไม่ใช่ UUID = `400 INVALID_SHARE_TOKEN`
   - `shareToken` รูปแบบถูกแต่ไม่มีจริง = `404 SHARE_NOT_FOUND`
   - body/code ใหม่สร้างด้วย `errorBody` (`server/src/errors.ts:26-31`)
10. **ที่อยู่ของสคีมา `share_link`:** อยู่ที่ `src/sharing/repositories/schema.ts`
    - FK ไป `test_result.id` อ้างผ่านตาราง `testResult` ที่ export จาก `src/assessment/public/` ใช้เพื่ออ้าง FK เท่านั้น Sharing ห้าม query `test_result` เอง
    - เพิ่มไฟล์สคีมาของ Sharing ใน `server/drizzle.config.ts`
11. **กฎ dependency-cruiser ใหม่:** ทุกไฟล์ใน `src/sharing/` รวม `acl/` import จาก `src/assessment/` ได้เฉพาะ `src/assessment/public/` โดยตัดข้อยกเว้นของ `acl/` ที่ `server/.dependency-cruiser.cjs:27` ออก
12. **public/ มีฟังก์ชันเบา 3 ตัวสำหรับ Sharing** (ชื่อให้เสนอตอน RED):
    - (1) โหลดผลพร้อมเช็กเจ้าของ: ห่อ `isOwner` เดิม และไม่ใช้ `getResult` เพราะ `getResult` โหลด compatibility และใช้แคชด้วย
    - (2) โหลดผลโดยไม่เช็กเจ้าของ: ชื่อต้องบอกชัดว่า "เรียกได้เฉพาะหลังพิสูจน์สิทธิ์ด้วย share token แล้ว" (ใช้ใน S2)
    - (3) อ่านตัวตนผู้ถามจาก `X-Guest-Token` + session: Sharing ใช้ได้โดยไม่ import identity ตรงๆ และใช้ logic เดียวกับ `get-result.controllers.ts:68-71`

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
  - Then ทั้งคู่ได้ `shareToken` เดียวกัน และมี 1 แถว
  - ต้องพิสูจน์ด้วยเทส concurrency จริง ก่อนล็อกสถานการณ์ของเทส ให้อ่านโค้ดและสคีมาเพื่อยืนยันก่อนว่า `UNIQUE` + `ON CONFLICT` ทำงานอย่างไรจริง
- **AC4 แชร์ไม่ได้ (มี proof)**
  - Given ผู้ถามส่ง proof มาแล้ว แต่ไม่ใช่เจ้าของผล หรือไม่มีผลนั้น
  - When เรียก `POST /share`
  - Then ได้ `404 RESULT_NOT_FOUND` ตัวเดียวกันทุกกรณี (error body เดิมของ assessment) และไม่มีแถวใหม่
- **AC5 ผลที่ claim แล้ว**
  - Given ผล guest ที่ถูก claim แล้ว (`guest_token` ถูกล้าง)
  - When เจ้าของเรียก `POST /share` ด้วย session
  - Then แชร์ได้ และลิงก์เดิม (ถ้ามี) ยังใช้ได้
- **AC6 สคีมาและ migration**
  - Given `src/sharing/repositories/schema.ts` ที่อ้าง FK ผ่าน `testResult` จาก `src/assessment/public/` และ `server/drizzle.config.ts` ที่มีไฟล์สคีมาของ Sharing
  - When รัน drizzle generate
  - Then migration ใหม่ (ลำดับถัดจาก `0007`) สร้างแค่ตาราง `share_link` ดังนี้:
    - `id` uuid PK
    - `result_id` uuid NOT NULL UNIQUE, FK ไป `test_result.id` แบบ `ON DELETE RESTRICT`
    - `token` uuid NOT NULL UNIQUE
    - `created_at` timestamptz NOT NULL default now
  - และโค้ดของ Sharing ไม่ query `test_result` เอง
- **AC7 กฎ dependency-cruiser และ canary**
  - Given กฎใน `server/.dependency-cruiser.cjs` ที่ปรับแล้ว: ทุกไฟล์ใน `src/sharing/` (รวม `acl/`) import จาก `src/assessment/` ได้เฉพาะ `src/assessment/public/`
  - When รัน canary ใน `server/src/dependency-rules.test.ts`
  - Then ผลเป็นดังนี้:
    - (ก) `sharing/acl` → `assessment/public/` ผ่าน
    - (ข) `sharing/acl` → `assessment/services/` ถูกจับ
    - (ค) `sharing/controllers` → `assessment/` ส่วนใน ถูกจับ
- **AC8 shape ของ response และ security-debt**
  - Given response ใดๆ ของ `POST /share`
  - Then ไม่มี `user_id` และ `guest_token`
  - และ controller ติด `TODO(security-debt)` เรื่อง rate-limit
- **AC9 input ผิด**
  - Given `resultId` ไม่ส่งหรือไม่ใช่ UUID
  - Then ได้ `400 INVALID_RESULT_ID`
  - Given ไม่มีทั้ง `X-Guest-Token` และ session
  - Then ได้ `400 AUTH_REQUIRED`
  - ทั้งสองกรณีไม่มีแถวใหม่
- **AC10 ฟังก์ชันเบา 3 ตัวใน `src/assessment/public/`**
  - Given public/ มีฟังก์ชันตามข้อตัดสินใจ 12
  - Then ฟังก์ชัน (1) ห่อ `isOwner` เดิม ไม่เขียนนิยามเจ้าของซ้ำ และไม่เรียก `getResult`
  - Then ฟังก์ชัน (2) มีชื่อที่บอกว่าเรียกได้เฉพาะหลังพิสูจน์สิทธิ์ด้วย share token แล้ว
  - Then ฟังก์ชัน (3) ใช้ logic เดียวกับ `get-result.controllers.ts:68-71` (guest token ก่อน แล้วค่อย session และไม่มี fallback) และ Sharing ใช้ได้โดยไม่ import `src/identity/` ตรงๆ
  - ถ้าสกัด (3) ออกมาแล้ว `get-result` controller เรียกตัวเดียวกันได้ โดยพฤติกรรมเดิมไม่เปลี่ยนและเทสเดิมเขียวทั้งหมด ให้ทำ เพื่อให้นิยามผู้ถามมีที่เดียว
  - ถ้าต้องเปลี่ยนพฤติกรรม ให้หยุดและรายงาน

## Backend Layer Breakdown
- Migration: `share_link` (ลำดับถัดจาก `0007`) จาก `src/sharing/repositories/schema.ts`
- Assessment public (`src/assessment/public/`):
  - ฟังก์ชัน (1)-(3) ตามข้อตัดสินใจ 12
  - `testResult` สำหรับอ้าง FK
- dependency-cruiser: ปรับกฎตามข้อตัดสินใจ 11 และปรับ/เพิ่ม canary
- Sharing repository: `INSERT ... ON CONFLICT (result_id)` และอ่าน token ที่มีอยู่
- Sharing service: เช็กเจ้าของผ่านฟังก์ชัน (1) ก่อน แล้วค่อยสร้างหรือคืนลิงก์
- Route: `POST /share` + Zod schema (body, header) + `TODO(security-debt)` วางเหนือ `return routes.openapi(` เหมือน `claim-result.controllers.ts:64`

รูปแบบ TODO ให้ตรงกับของเดิม:
```ts
// TODO(security-debt): OWASP API4 — ยังไม่มี rate limit ของ POST /share (ทำพร้อม Cloudflare Rate Limiting ของ submit ก่อน deploy จริง)
```

## OWASP
| ข้อ | ความเสี่ยง | ครอบด้วย |
|---|---|---|
| API1 BOLA | แชร์ผลของคนอื่น | AC4: นิยามเจ้าของมีที่เดียว (`isOwner` ผ่าน public/) และ 404 เหมือนกันทุกกรณี |
| API3 | response รั่ว `user_id`/`guest_token` | AC8: response มีแค่ `{ shareToken }` |
| API4 | แถวบวมจากการกดซ้ำหรือกดพร้อมกัน | AC1-3: `UNIQUE(result_id)` + `ON CONFLICT` |
| API4 | ไม่มี rate-limit | หนี้ตาม SD-1 (backlog Epic 5): `TODO(security-debt)` ใน controller |

## แผนเทส RED (เขียนก่อนโค้ด)
- `POST /share — AC1 first share`: `returns 201 with { shareToken } and exactly one share_link row`
- `POST /share — AC2 share again`: `returns 200 with the same shareToken, still one row`
- `POST /share — AC3 two shares at the same time`: `both get the same shareToken and there is one row`
- `POST /share — AC4 cannot share: one identical 404`: `not the owner / no such result → same 404 RESULT_NOT_FOUND, no row`
- `POST /share — AC5 claimed guest result`: `the owner shares with the session after claim; an existing link still works`
- `share_link migration — AC6`: `has id/result_id/token/created_at with UNIQUE and FK RESTRICT; the new migration creates only share_link`
- `dependency rules — AC7`: (ก) `sharing/acl -> assessment/public is allowed`, (ข) `sharing/acl -> assessment/services is caught`, (ค) `sharing/controllers -> assessment internals is caught`
- `POST /share — AC8 response shape`: `the body has only shareToken (no user_id, no guest_token)`
- `POST /share — AC9 bad input`: `resultId missing / not a UUID → 400 INVALID_RESULT_ID; no proof → 400 AUTH_REQUIRED; no row`
- `assessment public — AC10`: ฟังก์ชัน (1) เจ้าของได้ผล ไม่ใช่เจ้าของหรือไม่มีผลได้ error ตัวเดียวกัน, ฟังก์ชัน (3) guest token มาก่อน session
- `GET /results/:resultId` เทสเดิมทั้งหมดยังเขียว (ถ้าสกัดฟังก์ชัน (3) ไปใช้ร่วม)
- `POST /share — OpenAPI`: `is documented`

## นอกขอบเขต
- GET /share/:shareToken (S2) และ compare (S3)
- แคช
- rate-limit จริง (ติดแค่ TODO)
- `shareUrl` ใน response
- ลบหรือเพิกถอนลิงก์ และวันหมดอายุของลิงก์
- งาน Frontend

## ให้ยืนยันกับโค้ดจริงตอน RED
- **ชื่อฟังก์ชัน (1)-(3) ใน public/:** ให้เสนอตอน RED
- **วิธีห่อ `createOptionalAuth`** (`server/src/identity/middleware/optional-auth.ts:26-32`) ให้ Sharing ใช้ได้:
  - route factory ของ Sharing ต้องรับ `auth?: Auth` และใช้ `OptionalAuthEnv` / `OPTIONAL_SESSION_SECURITY`
  - สามตัวนี้อยู่ใน `src/identity/` และ depcruise นับ `import type` ด้วย (`.dependency-cruiser.cjs:58-59`)
  - ต้องดูว่า re-export ผ่าน public/ ได้หรือไม่
- **การ re-export body/hook/schema ผ่าน public/:**
  - `RESULT_NOT_FOUND_BODY`, `AUTH_REQUIRED_BODY`, `INVALID_RESULT_ID_BODY`, `resultRequestHook` อยู่ใน `assessment/controllers/result-errors.ts`
  - schema `ResultNotFoundResponse`, `InvalidGetResultRequestResponse`, `GetResultHeaders` อยู่ใน `assessment/schema/get-result.schema.ts`
  - Sharing ใช้ของเดิมได้ก็ต่อเมื่อ re-export ผ่าน public/ (ข้อตัดสินใจ 11) แต่ข้อตัดสินใจ 12 ระบุไว้แค่ฟังก์ชัน 3 ตัวกับ `testResult`
- **`resultRequestHook` กับ body:** hook map ทุก target ที่ไม่ใช่ `header` เป็น `INVALID_RESULT_ID` (`result-errors.ts:28-29`) ต้องยืนยันว่าครอบ target `json` ของ body ได้ตรง
  - body ที่ไม่ใช่ JSON: Hono throw `HTTPException` 400 ก่อนถึง hook (ดู `submit-test.controllers.ts:64-69`) ผลยังไม่ได้ระบุ
- **ลำดับ 400:** เมื่อ `resultId` ผิดและไม่มี proof พร้อมกัน ใน `GET /results/:resultId` validation (`INVALID_RESULT_ID`) มาก่อนการเช็ก proof ใน handler ต้องยืนยันว่าเป็นแบบเดียวกัน
- **canary เดิมขัดกับกฎใหม่:**
  - control `"sharing/acl -> assessment"` (`server/src/dependency-rules.test.ts:70`) ยืนยันว่า `sharing/acl` → `assessment/services/target.ts` ต้องผ่าน แต่ตามกฎใหม่ทางนี้ถูกจับ จึงต้องย้ายไปเป็นกรณี (ข)
  - control `"sharing -> assessment/public"` (`:71-74`) ยังผ่านตามกฎใหม่
  - comment ของกฎ (`.dependency-cruiser.cjs:8`, `:23-25`) ยังพูดถึง `acl/`
- **AC3:** อ่านพฤติกรรม `ON CONFLICT DO NOTHING` / `DO UPDATE ... RETURNING` ของ Postgres และ Drizzle ก่อนล็อกเทส
  - เมื่อชนกัน `DO NOTHING` ไม่คืนแถว
  - ต้องดูว่าแยก `201` กับ `200` และอ่าน token เดิมกลับได้อย่างไรโดยไม่เช็กก่อน
- **AC6:** ยืนยันว่า drizzle-kit ไม่สร้าง `test_result` ซ้ำเมื่อสคีมาของ Sharing import `testResult` ผ่าน public/ (`drizzle.config.ts:5` อ่านไฟล์สคีมาตามรายการ)
- **AC10 ฟังก์ชัน (2) ยังไม่มีผู้ใช้ในใบนี้:** มีผู้ใช้ใน S2 เท่านั้น ส่วนหลักเดิม "export เฉพาะที่ใช้ในใบนี้" ใช้กับของอื่นใน public/

## เกณฑ์เสร็จ
- `cd server && bun run verify` เขียว (check → typecheck → lint:deps → test)
- เทส RED ข้างบนทั้งหมดเขียว
- migration ใหม่อยู่ใน `server/drizzle/` และ `global-setup.ts` migrate ฐาน test ได้

## โน้ต
- `test_result` เป็นของ Assessment ส่วน `share_link` เป็นของ Sharing
- `ON DELETE RESTRICT` ทำให้ผลที่มีลิงก์ถูกลบไม่ได้โดยไม่ตั้งใจ ซึ่งสอดคล้องกับ `test_result.user_id` (`schema.ts:50-56`)
