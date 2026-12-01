# Ticket S3 — Compare with a shared result (GET /share/:shareToken/compare)

**Epic:** 4 — Sharing & Compare
**Feature:** S — Sharing (Compare)
**Bounded Context:** Sharing (🟡 Supporting) — อ่านผลและ compatibility จาก Assessment ผ่าน `src/assessment/public/` เท่านั้น
**น้ำหนัก:** 🟡 Supporting
**Depends on:** S2 (token → result)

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
- `400 AUTH_REQUIRED` → ไม่มีทั้ง `X-Guest-Token` และ session, หรือ `X-Guest-Token` ว่าง
- `404 SHARE_NOT_FOUND` → `shareToken` รูปแบบถูกแต่ไม่มีจริง
- `404 RESULT_NOT_FOUND` → `myResultId` ไม่ใช่ของผู้ถาม หรือไม่มีผลนั้น

ลำดับตรวจ (ตัดสิน 2026-12-01: ตามเฟรมเวิร์ก @hono/zod-openapi ซึ่งตรวจ query → param → header ที่ `node_modules/@hono/zod-openapi/dist/index.cjs:96-111` แล้วจึงเข้า handler):
1. รูปแบบ `myResultId` (query) → 400 `INVALID_RESULT_ID`
2. รูปแบบ `shareToken` (param) → 400 `INVALID_SHARE_TOKEN`
3. header `X-Guest-Token` ว่าง → 400 `AUTH_REQUIRED`
4. (handler) ไม่มี proof เลย → 400 `AUTH_REQUIRED`
5. lookup token → 404 `SHARE_NOT_FOUND`
6. เจ้าของ `myResultId` → 404 `RESULT_NOT_FOUND`

ถ้า `myResultId` และ `shareToken` ผิดทั้งคู่ จะได้ `INVALID_RESULT_ID`

### พฤติกรรมเดิมของ `GET /results/:resultId` เมื่อ `X-Guest-Token` ว่าง (ทำตามทุกประการ)
- header schema คือ `z.string().min(1).optional()` (`server/src/assessment/schema/get-result.schema.ts:16`) ค่าว่างจึงไม่ผ่าน validation
- hook แปลง target `header` ที่ไม่ผ่านเป็น `400 AUTH_REQUIRED` (`server/src/assessment/controllers/result-errors.ts:28`)
- การตรวจนี้เกิดตอน validation ก่อนถึง handler ผลจึงเป็น `400 AUTH_REQUIRED` แม้มี session ที่ใช้ได้ (ไม่ fallback ไปใช้ session)
- เทสเดิมที่ล็อกไว้:
  - `"GET result: X-Guest-Token empty"` ได้ `400 AUTH_REQUIRED` (`server/src/error-responses.test.ts:108-113`)
  - `"bad resultId AND empty token (param checked first)"` ได้ `400 INVALID_RESULT_ID` (`:126-131`) แปลว่ารูปแบบ param ถูกตรวจก่อน header

## ข้อตัดสินใจที่ล็อกแล้ว
3. **ป้ายความเข้ากันมี 5 รหัส:** `SAME_TYPE`, `GOLDEN_PAIR`, `COMPATIBLE`, `CHALLENGING`, `NEUTRAL`
   - ลำดับตัดสิน: `SAME_TYPE` → `GOLDEN_PAIR` → ตาราง `mbti_type_compatibility` → `NEUTRAL`
   - ข้อเท็จจริงของข้อมูลจริง (`server/src/assessment/repositories/seed-data.ts`):
     - compatibility สมมาตร 96/96 แถว
     - golden pair ไม่อยู่ในตารางนั้น (`:51-52`)
     - ไม่มีแถวที่เทียบกับตัวเอง
4. **Sharing อ่านข้อมูลจาก Assessment ผ่าน `src/assessment/public/` เท่านั้น:** ห้ามเขียนนิยามเจ้าของผลซ้ำ และไม่ export `isOwner` ตรงๆ
6. **shareToken เป็น `crypto.randomUUID()`**
7. **ไม่ใช้แคชใน Epic นี้:** controller ติด `TODO(security-debt)` เรื่อง rate-limit (OWASP API4) ลงท้ายด้วย `SD-1` เหมือน S1/S2
8. **auth ของ compare:** ใช้ `X-Guest-Token` หรือ session เหมือน `GET /results/:resultId`
   - อ่านผ่านฟังก์ชันอ่านตัวตนผู้ถามที่ `app.ts` ฉีดให้ (S1)
   - Sharing ไม่ import identity
9. **รูปแบบ error:** ตามตาราง API ข้างบน body มาจาก `src/sharing/schema/errors.ts` (S1)
11. **กฎ import:** ทุกไฟล์ใน `src/sharing/` (รวม `acl/`) import จาก `src/assessment/` ได้เฉพาะ `src/assessment/public/`
12. **public/ ที่ใช้ในใบนี้ (ตัดสิน 2026-12-01):**
    - `findOwnedResult(db, myResultId, viewer)` ของ S1 คืน `{ id, mbtiType }`
      - เพิ่ม `mbtiType` ให้ได้ `myType`
      - ตัวห่อ `isOwner` ยังมีที่เดียว และพฤติกรรมของ POST /share ไม่เปลี่ยน
    - `findResultAfterShareTokenCheck` ของ S2 ใช้เอาแค่ `mbtiType` ของอีกฝั่ง ไม่สร้างฟังก์ชันใหม่ (S3 เป็นผู้เรียกที่สอง)
    - เพิ่มในใบนี้: `findTypePairFacts(db, myType, theirType): Promise<{ goldenPair, kind: "compatible" | "challenging" | null } | undefined>`
      - รวมสองฟังก์ชันเดิมเป็นตัวเดียว
      - ใช้ 1 query: `mbti_type_info` left join `mbti_type_compatibility`
    - ทั้งหมดผ่าน public/ เท่านั้น ห้ามเรียก repository ของ assessment ตรง และไม่ใช้แคช (ไม่ใช้ `cacheAside` / `compatCacheKey`)
    - ถ้า `findTypePairFacts` คืน `undefined` (type จาก DB ที่ไม่มีในตารางอ้างอิง ซึ่งไม่ควรเกิด) ให้ throw ได้ 500 ห้ามตอบ 404 หรือ label หลอก
13. **ลำดับตรวจ:** ตามเฟรมเวิร์ก (ดูหัวข้อ API) ถ้า `myResultId` และ `shareToken` ผิดทั้งคู่ได้ `INVALID_RESULT_ID`
14. **ฟังก์ชัน label แบบ pure:** `compatibilityLabel(myType, theirType, facts)` อยู่ที่ `src/sharing/services/compatibility-label.ts` เพราะ CompatibilityLabel เป็นภาษาของ Sharing ส่วน Assessment แค่ส่งข้อมูลดิบ
15. **ไม่ทำกฎ depcruise ล็อกรายชื่อผู้เรียก `findResultAfterShareTokenCheck`:**
    - id ปลอมเกิดได้ทางเดียวคือการ cast เป็น `ShareVerifiedResultId`
    - จึงล็อกด้วยเทสที่สแกนจุด cast แทน (`src/share-verified-cast.test.ts`) ให้มีได้แค่ที่ `sharing/repositories/share-link.repository.ts`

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
  - ถ้าผิดทั้งคู่ ได้ `INVALID_RESULT_ID` (query ถูกตรวจก่อน param ตามเฟรมเวิร์ก)
- **AC7 เทียบกับลิงก์ของตัวเอง**
  - Given ลิงก์ของผลของผู้ถามเอง
  - When compare ด้วย `myResultId` ของตัวเอง
  - Then ได้ `SAME_TYPE`
- **AC8 shape ของ response**
  - Then response มีแค่ `label`, `myType`, `theirType`
- **AC9 security-debt**
  - Then controller ติด `TODO(security-debt)` เรื่อง rate-limit
- **AC10 ไม่มี proof**
  - Given params รูปแบบถูก แต่ไม่มีทั้ง `X-Guest-Token` และ session หรือ `X-Guest-Token` ว่าง
  - Then ได้ `400 AUTH_REQUIRED` เหมือนพฤติกรรมเดิมของ `GET /results/:resultId` ทุกประการ รวมถึงกรณีที่ token ว่างแต่มี session
- **AC11 ลำดับตรวจ**
  - Given request ที่ผิดหลายจุดพร้อมกัน
  - Then error ที่ได้เป็นไปตามลำดับในหัวข้อ API
  - ตัวอย่าง:
    - token ไม่มีจริงและไม่มี proof ได้ `400 AUTH_REQUIRED`
    - token ไม่มีจริงและ `myResultId` ไม่ใช่ของผู้ถาม ได้ `404 SHARE_NOT_FOUND`

## Backend Layer Breakdown
- Assessment:
  - repository ใหม่ของ pair facts
  - `findResultOwnerById` เพิ่ม `mbti_type`
  - public/ ได้ `findTypePairFacts` และ `findOwnedResult` คืน `mbtiType` (ไม่ใช้แคช)
- Service:
  - `compatibility-label.ts` (pure)
  - `compare-share.services.ts` ตามลำดับ: proof → token → เจ้าของ → theirType → pair facts → label
  - ทุกขั้นอ่านอย่างเดียว ไม่ต้องใช้ transaction
- Route:
  - `GET /share/{shareToken}/compare` + Zod schema (param, query, header)
  - hook ใหม่: query ผิดได้ `INVALID_RESULT_ID`, param ผิดได้ `INVALID_SHARE_TOKEN`, header ผิดได้ `AUTH_REQUIRED`
  - security = `SHARE_OPTIONAL_SESSION_SECURITY`
  - `TODO(security-debt)` วางเหนือ `return routes.openapi(`
- `app.ts`: `createShareCompareRoutes(db, createViewerReader(auth))` นอก `if (auth)`

รูปแบบ TODO ให้ตรงกับของจริงใน S1/S2:
```ts
// TODO(security-debt): OWASP API4 — ยังไม่มี rate limit ของ GET /share/:shareToken/compare (ทำพร้อม Cloudflare Rate Limiting ของ submit ก่อน deploy จริง, SD-1)
```

## OWASP
| ข้อ | ความเสี่ยง | ครอบด้วย |
|---|---|---|
| API1 BOLA | ใช้ผลของคนอื่นเป็น `myResultId` | AC5: นิยามเจ้าของมีที่เดียว (`isOwner` ผ่าน public/) และ 404 `RESULT_NOT_FOUND` แบบเดียวกับ GET /results |
| API3 | response รั่ว id หรือข้อมูลส่วนตัว | AC8: มีแค่ `label`, `myType`, `theirType` |
| API4 | ไม่มี rate-limit | หนี้ตาม SD-1 (backlog Epic 5): `TODO(security-debt)` ใน controller |

## แผนเทส RED (เขียนก่อนโค้ด)
ที่วางเทส (2026-12-01):
- `server/src/compatibility-label.test.ts` (AC2-4): วางที่ `src/` เพราะอ่าน `assessment/repositories/seed-data.ts` และกฎ `sharing-to-assessment-only-via-public` จับไฟล์เทสด้วย
- `server/src/share-compare.test.ts` (HTTP): วางที่ `src/` เพราะต้องใช้ session จาก fake-google
- `server/src/assessment/public/public.test.ts`: `findTypePairFacts` และ `findOwnedResult` คืน `mbtiType`
- `server/src/error-responses.test.ts` (H4 net)
- `server/src/share-verified-cast.test.ts`: ล็อกจุด cast

รายชื่อเทส:
- `compare label — AC2 decision order`: `SAME_TYPE before GOLDEN_PAIR before the table before NEUTRAL`
- `compare label — AC3 symmetric`: `label(A,B) equals label(B,A) for all 256 type pairs`
- `compare label — AC4 pins the seed`: `256 pairs → SAME_TYPE 16, GOLDEN_PAIR 16, COMPATIBLE 32, CHALLENGING 64, NEUTRAL 128`
- `GET /share/:shareToken/compare — AC1 owner compares`: `returns 200 with { label, myType, theirType }` (ทั้งแบบ guest token และแบบ session)
- `GET /share/:shareToken/compare — AC5 not found`: `unknown token → 404 SHARE_NOT_FOUND; myResultId not mine / missing → 404 RESULT_NOT_FOUND`
- `GET /share/:shareToken/compare — AC6 bad params`: `myResultId missing / not a UUID → 400 INVALID_RESULT_ID; shareToken not a UUID → 400 INVALID_SHARE_TOKEN; both → INVALID_RESULT_ID`
- `GET /share/:shareToken/compare — AC7 my own link`: `returns SAME_TYPE`
- `GET /share/:shareToken/compare — AC8 response shape`: `the body has only label, myType, theirType`
- `GET /share/:shareToken/compare — AC10 no proof`: `no proof / empty X-Guest-Token (even with a session) → 400 AUTH_REQUIRED`
- `GET /share/:shareToken/compare — AC11 check order`: `myResultId (query) → shareToken (param) → header → proof → token → owner`
- `GET /share/:shareToken/compare — OpenAPI`: `is documented`

## นอกขอบเขต
- แคช (รวมถึงการใช้ `cacheAside` / `compatCacheKey` ของ CACHE-1)
- rate-limit จริง
- คำอธิบายหรือข้อความของแต่ละ label (มีแค่รหัส)
- เก็บประวัติการ compare
- แก้ seed ของ `mbti_type_compatibility`
- งาน Frontend
- `server/src/db/generate-erd.ts`: เป็นงานตอนปิด Epic ไม่ทำในใบนี้

## ให้ยืนยันกับโค้ดจริงตอน RED
ข้อที่เคยค้างได้ข้อสรุปแล้วทั้งหมด (2026-12-01):
- **ลำดับ validation:** ยอมตามเฟรมเวิร์ก (ข้อตัดสินใจ 13) และมีเทส AC11 ล็อกลำดับจริง
- **ฟังก์ชันใหม่ใน public/:** `findTypePairFacts` (ข้อตัดสินใจ 12)
- **ข้อมูลที่เทส AC3-4 ใช้:**
  - เทส pure อ่าน `seed-data.ts` ตรงๆ
  - เทส integration ของ `findTypePairFacts` อ่านฐาน test 6 คู่
  - วันนี้ฐาน test ตรงกับ seed 96/96 แถว
  - ความเสี่ยง: `seedReferenceData` ใช้ `onConflictDoNothing` ถ้า seed เปลี่ยน `kind` ของคู่เดิม ฐาน test ที่มีอยู่แล้วจะไม่อัปเดต (จดใน HANDOFF)

## เกณฑ์เสร็จ
- `cd server && bun run verify` เขียว (check → typecheck → lint:deps → test)
- เทส RED ข้างบนทั้งหมดเขียว

## โน้ต
- `myType` มาจากผลของผู้ถาม (หลังเช็กเจ้าของ) ส่วน `theirType` มาจากผลของลิงก์ ไม่รับ type จาก client
- ถ้าแก้ seed ของ `mbti_type_compatibility` เทส AC4 จะแดง ซึ่งเป็นสิ่งที่ตั้งใจ
