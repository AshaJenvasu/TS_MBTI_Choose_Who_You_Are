# Ticket S3 — Compare with a shared result (GET /share/:shareToken/compare)

**Epic:** 4 — Sharing & Compare
**Feature:** S — Sharing (Compare)
**Bounded Context:** Sharing (🟡 Supporting) — อ่านผลและ compatibility จาก Assessment ผ่าน `src/assessment/public/` เท่านั้น
**น้ำหนัก:** 🟡 Supporting
**Depends on:** S2 (token → result ผ่านฟังก์ชัน (2))

## User Story
**As a** คนที่เปิดลิงก์แชร์และมีผลของตัวเอง
**I want** เทียบ type ของฉันกับ type ในลิงก์
**So that** รู้ว่าเราเข้ากันแบบไหน

## API
`GET /share/{shareToken}/compare?myResultId=...` — auth ด้วย `X-Guest-Token` หรือ session เหมือน `GET /results/:resultId`

response:
- `200` → `{ label, myType, theirType }`
- `400 INVALID_SHARE_TOKEN` → `shareToken` ไม่ใช่ UUID
- `400 INVALID_RESULT_ID` → `myResultId` ไม่ส่งหรือไม่ใช่ UUID
- `400 AUTH_REQUIRED` → ไม่มีทั้ง `X-Guest-Token` และ session
- `404 SHARE_NOT_FOUND` → `shareToken` รูปแบบถูกแต่ไม่มีจริง
- `404 RESULT_NOT_FOUND` → `myResultId` ไม่ใช่ของผู้ถาม หรือไม่มีผลนั้น

ลำดับตรวจ:
1. รูปแบบ params (400)
2. มี proof หรือไม่ (400 `AUTH_REQUIRED`)
3. lookup token (404 `SHARE_NOT_FOUND`)
4. เจ้าของ `myResultId` (404 `RESULT_NOT_FOUND`)

## ข้อตัดสินใจที่ล็อกแล้ว
3. **ป้ายความเข้ากันมี 5 รหัส:** `SAME_TYPE`, `GOLDEN_PAIR`, `COMPATIBLE`, `CHALLENGING`, `NEUTRAL`
   - ลำดับตัดสิน: `SAME_TYPE` → `GOLDEN_PAIR` → ตาราง `mbti_type_compatibility` → `NEUTRAL`
   - ข้อเท็จจริงของข้อมูลจริง (`server/src/assessment/repositories/seed-data.ts`):
     - compatibility สมมาตร 96/96 แถว
     - golden pair ไม่อยู่ในตารางนั้น (`:51-52`)
     - ไม่มีแถวที่เทียบกับตัวเอง
4. **Sharing อ่านข้อมูลจาก Assessment ผ่าน `src/assessment/public/` เท่านั้น:**
   - ฟังก์ชันใน public/ ห่อ `isOwner` เดิม (`get-result.services.ts:41-47`)
   - ห้ามเขียนนิยามเจ้าของผลซ้ำ และไม่ export `isOwner` ตรงๆ
6. **shareToken เป็น `crypto.randomUUID()`**
7. **ไม่ใช้แคชใน Epic นี้:** controller ติด `TODO(security-debt)` เรื่อง rate-limit (OWASP API4) ตามรูปแบบของ submit/claim
8. **auth ของ compare:** ใช้ `X-Guest-Token` หรือ session เหมือน `GET /results/:resultId` อ่านผ่านฟังก์ชัน (3) ของ public/ (สร้างใน S1)
9. **รูปแบบ error:** ตามตาราง API ข้างบน body/code ใหม่สร้างด้วย `errorBody` (`server/src/errors.ts:26-31`)
11. **กฎ import:** ทุกไฟล์ใน `src/sharing/` (รวม `acl/`) import จาก `src/assessment/` ได้เฉพาะ `src/assessment/public/`
12. **สิ่งที่ต้องการจาก public/:**
    - ฟังก์ชัน (1) โหลดผลพร้อมเช็กเจ้าของ ใช้กับ `myResultId`
    - ฟังก์ชัน (2) โหลดผลโดยไม่เช็กเจ้าของ ใช้กับผลของลิงก์ หลัง lookup token สำเร็จ
    - ฟังก์ชัน (3) อ่านตัวตนผู้ถาม
    - เพิ่มในใบนี้:
      - ข้อมูล compat ระหว่าง 2 type ที่คืน compatible / challenging / ไม่มี
      - `goldenPair` ของ type
    - ทั้งหมดผ่าน public/ เท่านั้น ห้ามเรียก repository ของ assessment ตรง และไม่ใช้แคช (ไม่ใช้ `cacheAside` / `compatCacheKey`)

## Acceptance Criteria
- **AC1 เทียบได้**
  - Given ผู้ถามพิสูจน์ได้ว่าเป็นเจ้าของ `myResultId` และ token ถูกต้อง
  - When เรียก compare
  - Then ได้ `200` + `{ label, myType, theirType }`
- **AC2 ลำดับตัดสินป้าย**
  - Given type คู่หนึ่ง
  - When คำนวณ label
  - Then ตัดสินตามลำดับ `SAME_TYPE` → `GOLDEN_PAIR` → ตาราง `mbti_type_compatibility` → `NEUTRAL`
- **AC3 สมมาตร**
  - Given type ครบ 256 คู่
  - When คำนวณ label ทั้งสองทิศ
  - Then `label(A,B) = label(B,A)` ทุกคู่
- **AC4 ตรึงข้อสมมติของ seed**
  - Given seed ปัจจุบัน
  - When นับ label ของทั้ง 256 คู่
  - Then ได้ `SAME_TYPE` 16, `GOLDEN_PAIR` 16, `COMPATIBLE` 32, `CHALLENGING` 64, `NEUTRAL` 128
  - ถ้า seed เปลี่ยน เทสนี้ต้องแดง
- **AC5 404**
  - Given params รูปแบบถูกและมี proof แต่ `shareToken` ไม่มีจริง
  - Then ได้ `404 SHARE_NOT_FOUND`
  - Given token พบแล้ว แต่ `myResultId` ไม่ใช่ของผู้ถามหรือไม่มีผลนั้น
  - Then ได้ `404 RESULT_NOT_FOUND`
- **AC6 params ผิด**
  - Given `myResultId` ไม่ส่งหรือไม่ใช่ UUID
  - Then ได้ `400 INVALID_RESULT_ID`
  - Given `shareToken` ไม่ใช่ UUID
  - Then ได้ `400 INVALID_SHARE_TOKEN`
- **AC7 เทียบกับลิงก์ของตัวเอง**
  - Given ลิงก์ของผลของผู้ถามเอง
  - When compare ด้วย `myResultId` ของตัวเอง
  - Then ได้ `SAME_TYPE`
- **AC8 shape ของ response**
  - Then response มีแค่ `label`, `myType`, `theirType`
- **AC9 security-debt**
  - Then controller ติด `TODO(security-debt)` เรื่อง rate-limit
- **AC10 ไม่มี proof**
  - Given params รูปแบบถูก แต่ไม่มีทั้ง `X-Guest-Token` และ session
  - Then ได้ `400 AUTH_REQUIRED`
- **AC11 ลำดับตรวจ**
  - Given request ที่ผิดหลายจุดพร้อมกัน
  - Then error ที่ได้เป็นไปตามลำดับ: รูปแบบ params (400) → proof (`400 AUTH_REQUIRED`) → token (`404 SHARE_NOT_FOUND`) → เจ้าของ `myResultId` (`404 RESULT_NOT_FOUND`)
  - ตัวอย่าง:
    - token ไม่มีจริงและไม่มี proof ได้ `400 AUTH_REQUIRED`
    - token ไม่มีจริงและ `myResultId` ไม่ใช่ของผู้ถาม ได้ `404 SHARE_NOT_FOUND`

## Backend Layer Breakdown
- Assessment public: เพิ่มฟังก์ชัน compat ระหว่าง 2 type (compatible / challenging / ไม่มี) และ `goldenPair` ของ type (ไม่ใช้แคช)
- Sharing ACL: เรียก public/ แล้วคืนเฉพาะค่าที่ใช้ตัดสินป้าย
- Service:
  - ฟังก์ชันคำนวณ label แบบ pure (เทส 256 คู่ได้โดยไม่ต่อ HTTP)
  - flow ตามลำดับตรวจข้างบน
- Route: `GET /share/{shareToken}/compare` + Zod schema (param, query, header) + `TODO(security-debt)` วางเหนือ `return routes.openapi(` เหมือน `claim-result.controllers.ts:64`

รูปแบบ TODO ให้ตรงกับของเดิม:
```ts
// TODO(security-debt): OWASP API4 — ยังไม่มี rate limit ของ GET /share/:shareToken/compare (ทำพร้อม Cloudflare Rate Limiting ของ submit ก่อน deploy จริง)
```

## OWASP
| ข้อ | ความเสี่ยง | ครอบด้วย |
|---|---|---|
| API1 BOLA | ใช้ผลของคนอื่นเป็น `myResultId` | AC5: นิยามเจ้าของมีที่เดียว (`isOwner` ผ่าน public/) และ 404 `RESULT_NOT_FOUND` แบบเดียวกับ GET /results |
| API3 | response รั่ว id หรือข้อมูลส่วนตัว | AC8: มีแค่ `label`, `myType`, `theirType` |
| API4 | ไม่มี rate-limit | หนี้ตาม SD-1 (backlog Epic 5): `TODO(security-debt)` ใน controller |

## แผนเทส RED (เขียนก่อนโค้ด)
- `compare label — AC2 decision order`: `SAME_TYPE before GOLDEN_PAIR before the table before NEUTRAL`
- `compare label — AC3 symmetric`: `label(A,B) equals label(B,A) for all 256 type pairs`
- `compare label — AC4 pins the seed`: `256 pairs → SAME_TYPE 16, GOLDEN_PAIR 16, COMPATIBLE 32, CHALLENGING 64, NEUTRAL 128`
- `GET /share/:shareToken/compare — AC1 owner compares`: `returns 200 with { label, myType, theirType }` (ทั้งแบบ guest token และแบบ session)
- `GET /share/:shareToken/compare — AC5 not found`: `unknown token → 404 SHARE_NOT_FOUND; myResultId not mine / missing → 404 RESULT_NOT_FOUND`
- `GET /share/:shareToken/compare — AC6 bad params`: `myResultId missing / not a UUID → 400 INVALID_RESULT_ID; shareToken not a UUID → 400 INVALID_SHARE_TOKEN`
- `GET /share/:shareToken/compare — AC7 my own link`: `returns SAME_TYPE`
- `GET /share/:shareToken/compare — AC8 response shape`: `the body has only label, myType, theirType`
- `GET /share/:shareToken/compare — AC10 no proof`: `returns 400 AUTH_REQUIRED`
- `GET /share/:shareToken/compare — AC11 check order`: `params → proof → token → owner`
- `GET /share/:shareToken/compare — OpenAPI`: `is documented`

## นอกขอบเขต
- แคช (รวมถึงการใช้ `cacheAside` / `compatCacheKey` ของ CACHE-1)
- rate-limit จริง
- คำอธิบายหรือข้อความของแต่ละ label (มีแค่รหัส)
- เก็บประวัติการ compare
- แก้ seed ของ `mbti_type_compatibility`
- งาน Frontend

## ให้ยืนยันกับโค้ดจริงตอน RED
- **ชื่อและ signature ของฟังก์ชันใหม่ใน public/:**
  - ฟังก์ชัน compat ระหว่าง 2 type และ `goldenPair` ของ type
  - ปัจจุบันมีแค่ `findCompatibilityByType` (`get-result.repository.ts:31-40`) ซึ่งคืนรายการทั้งหมดของ type เดียว
  - golden pair อยู่ใน `mbti_type_info.golden_pair_type`
- **ภายในขั้น "รูปแบบ params" เมื่อ `shareToken` และ `myResultId` ผิดพร้อมกัน:** ยังไม่ได้ระบุว่าจะได้ `INVALID_SHARE_TOKEN` หรือ `INVALID_RESULT_ID` ต้องดูลำดับ validation ของ `@hono/zod-openapi` (param กับ query) และ `target` ใน hook
- **header `X-Guest-Token` ที่เป็นสตริงว่าง:** ใน `GET /results/:resultId` ได้ `400 AUTH_REQUIRED` จาก hook ตอน validation (`get-result.schema.ts:16`, `result-errors.ts:28`) คือก่อนขั้น proof ต้องยืนยันว่ายังเข้ากับลำดับตรวจ
- **hook ของ Sharing:** ต้องแยก target `param` → `INVALID_SHARE_TOKEN`, `query` → `INVALID_RESULT_ID`, `header` → `AUTH_REQUIRED` เพราะ `resultRequestHook` เดิม map ทุกอย่างที่ไม่ใช่ header เป็น `INVALID_RESULT_ID` (`result-errors.ts:28-29`)
- **สิ่งที่เทส AC3-4 ใช้:** ต้องยืนยันว่าใช้ข้อมูลจาก seed (`seed-data.ts`) หรือจากฐาน test ที่ seed แล้วผ่านฟังก์ชันของ public/ (ทั้งสองแบบต้องแดงเมื่อ seed เปลี่ยน)
  - ตรวจแล้วจาก seed ปัจจุบัน: 240 คู่ที่ไม่ใช่ตัวเอง แบ่งเป็น 96 แถวในตาราง (32/64), golden 16 และไม่มีแถว 128

## เกณฑ์เสร็จ
- `cd server && bun run verify` เขียว (check → typecheck → lint:deps → test)
- เทส RED ข้างบนทั้งหมดเขียว

## โน้ต
- `myType` มาจากผลของผู้ถาม (หลังเช็กเจ้าของ) ส่วน `theirType` มาจากผลของลิงก์ ไม่รับ type จาก client
- ถ้าแก้ seed ของ `mbti_type_compatibility` เทส AC4 จะแดง ซึ่งเป็นสิ่งที่ตั้งใจ
