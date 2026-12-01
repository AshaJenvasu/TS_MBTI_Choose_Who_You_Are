# Ticket S2 — View shared result (GET /share/:shareToken)

**Epic:** 4 — Sharing & Compare
**Feature:** S — Sharing
**Bounded Context:** Sharing (🟡 Supporting) — อ่านผลจาก Assessment ผ่าน `src/assessment/public/` เท่านั้น
**น้ำหนัก:** 🟡 Supporting
**Depends on:** S1 (`share_link`, `src/assessment/public/`, `src/sharing/schema/errors.ts`)

## User Story
**As a** คนที่ได้รับลิงก์แชร์ (ไม่ต้อง login)
**I want** เปิดดูผลจากลิงก์นั้น
**So that** เห็น type และตัวละครของเพื่อน โดยไม่เห็นข้อมูลส่วนตัวของเจ้าของ

## API
`GET /share/{shareToken}` — public ไม่ต้อง auth
- `200` → SharedResultView: `{ mbtiType, character: { name, imageUrl, description }, house, goldenPair }`
- `400 INVALID_SHARE_TOKEN` → `shareToken` ไม่ใช่ UUID
- `404 SHARE_NOT_FOUND` → `shareToken` รูปแบบถูกแต่ไม่มีจริง

## ข้อตัดสินใจที่ล็อกแล้ว
2. **SharedResultView เป็น Anonymous เสมอ:** ไม่แสดงชื่อหรือข้อมูลส่วนตัว และไม่มีฟิลด์ชื่อเลย
4. **Sharing อ่านข้อมูลจาก Assessment ผ่าน `src/assessment/public/` เท่านั้น:** ห้ามเขียนนิยามเจ้าของผลซ้ำ และไม่ export `isOwner` ตรงๆ
6. **shareToken เป็น `crypto.randomUUID()`**
7. **ไม่ใช้แคชใน Epic นี้:** controller ติด `TODO(security-debt)` เรื่อง rate-limit (OWASP API4) ตามรูปแบบของ submit/claim
9. **รูปแบบ error:**
   - `shareToken` ไม่ใช่ UUID = `400 INVALID_SHARE_TOKEN`
   - `shareToken` รูปแบบถูกแต่ไม่มีจริง = `404 SHARE_NOT_FOUND`
   - body มาจาก `src/sharing/schema/errors.ts` ของ Sharing เอง (S1)
11. **กฎ import:** ทุกไฟล์ใน `src/sharing/` (รวม `acl/`) import จาก `src/assessment/` ได้เฉพาะ `src/assessment/public/` (กฎ `sharing-to-assessment-only-via-public` จาก S1)
12. **public/ เพิ่มในใบนี้:** ฟังก์ชันโหลดผลโดยไม่เช็กเจ้าของ
    - ชื่อต้องบอกชัดว่าเรียกได้เฉพาะหลังพิสูจน์สิทธิ์ด้วย share token แล้ว
    - เรียกเฉพาะหลัง lookup `share_link` สำเร็จ ถ้า token ไม่พบจะไม่เรียก
13. **Sharing นิยาม schema ของ response เอง:**
    - ฟิลด์ตรงกับ `GET /results/:resultId`: `mbtiType`, `character { name, imageUrl, description }`, `house`, `goldenPair` (`server/src/assessment/schema/get-result.schema.ts:24-33`)
    - ไม่ re-export ของ assessment

## Acceptance Criteria
- **AC1 เปิดลิงก์ได้**
  - Given `shareToken` ที่มีอยู่จริง
  - When เรียก `GET /share/{shareToken}` โดยไม่มี auth
  - Then ได้ `200` + SharedResultView ที่มี:
    - `mbtiType`
    - `character: { name, imageUrl, description }`
    - `house`
    - `goldenPair`
  - ชื่อและรูปของฟิลด์เหมือนฟิลด์ชุดเดียวกันใน `GET /results/:resultId`
- **AC2 ไม่มีข้อมูลส่วนตัว**
  - Given response `200` ของ AC1
  - Then ไม่มี `resultId`, `userId`, `guestToken`, ชื่อหรืออีเมล, คะแนนรายแกน และ `createdAt`
- **AC3 กันรั่วโดยโครงสร้าง**
  - Given ข้อมูลต้นทางจาก Assessment ที่มีฟิลด์เพิ่มเข้ามา
  - When Sharing แปลงเป็น SharedResultView
  - Then ฟิลด์ที่เพิ่มต้องไม่ปรากฏในผลลัพธ์ เพราะเลือกฟิลด์ทีละตัว ไม่ copy ทั้งก้อน
- **AC4 token ใช้ไม่ได้**
  - Given `shareToken` ที่ไม่ใช่ UUID
  - Then ได้ `400 INVALID_SHARE_TOKEN`
  - Given `shareToken` รูปแบบถูกแต่ไม่มีจริง
  - Then ได้ `404 SHARE_NOT_FOUND`
  - และในกรณีไม่พบ ฟังก์ชันโหลดผลโดยไม่เช็กเจ้าของไม่ถูกเรียก
- **AC5 security-debt**
  - Then controller ติด `TODO(security-debt)` เรื่อง rate-limit

## Backend Layer Breakdown
- Assessment public: ฟังก์ชันโหลดผลโดยไม่เช็กเจ้าของ (ข้อตัดสินใจ 12)
- Sharing repository: หา `result_id` จาก `token` ในตาราง `share_link`
- Sharing schema: schema ของ SharedResultView (ข้อตัดสินใจ 13)
- Service: token → `result_id` → (พบเท่านั้น) ฟังก์ชันโหลดผล → map ทีละฟิลด์เป็น view ถ้าไม่พบให้ throw error ที่แปลงเป็น `404 SHARE_NOT_FOUND`
- Route: `GET /share/{shareToken}` (public) + Zod schema + hook ของ Sharing ที่แปลง param ผิดเป็น `400 INVALID_SHARE_TOKEN` + `TODO(security-debt)` วางเหนือ `return routes.openapi(` เหมือน `claim-result.controllers.ts:64`

รูปแบบ TODO ให้ตรงกับของเดิม:
```ts
// TODO(security-debt): OWASP API4 — ยังไม่มี rate limit ของ GET /share/:shareToken (ทำพร้อม Cloudflare Rate Limiting ของ submit ก่อน deploy จริง)
```

## OWASP
| ข้อ | ความเสี่ยง | ครอบด้วย |
|---|---|---|
| API3 | view รั่วข้อมูลส่วนตัวหรือ id ภายใน | AC2: ไม่มีฟิลด์ต้องห้าม / AC3: เลือกทีละฟิลด์ |
| API4 | ไม่มี rate-limit (endpoint public) | หนี้ตาม SD-1 (backlog Epic 5): `TODO(security-debt)` ใน controller |

## แผนเทส RED (เขียนก่อนโค้ด)
- `GET /share/:shareToken — AC1 valid token`: `returns 200 with mbtiType, character { name, imageUrl, description }, house, goldenPair (no auth)`
- `GET /share/:shareToken — AC2 no personal data`: `the body has no resultId/userId/guestToken/name/email/axis scores/createdAt`
- `shared view mapping — AC3 picks fields one by one`: `an extra field on the Assessment data never reaches the SharedResultView`
- `GET /share/:shareToken — AC4 bad token`: `not a UUID → 400 INVALID_SHARE_TOKEN; unknown UUID → 404 SHARE_NOT_FOUND`
- `GET /share/:shareToken — OpenAPI`: `is documented`

## นอกขอบเขต
- compare (S3)
- แคช
- rate-limit จริง
- นับจำนวนการเปิดลิงก์
- OG image / meta สำหรับ preview ของลิงก์
- `compatibleTypes`, `challengingTypes` และ `breakdown` ใน view (AC1 ไม่ได้ระบุ)
- งาน Frontend
- `server/src/db/generate-erd.ts`: เป็นงานตอนปิด Epic ไม่ทำในใบนี้

## ให้ยืนยันกับโค้ดจริงตอน RED
- **ชื่อและรูปของข้อมูลที่ฟังก์ชันโหลดผลโดยไม่เช็กเจ้าของคืน:** ปัจจุบัน `findResultWithTypeInfoById` (`get-result.repository.ts:6-28`) คืน `userId`/`guestToken`/คะแนนรายแกนมาด้วย AC3 ต้องกันฟิลด์พวกนี้
- **เทส AC3 ต้องเทสได้จริง:** ต้องมีจุดให้ป้อนข้อมูลต้นทางที่มีฟิลด์เกิน เข้าไปในฟังก์ชัน map
- **การลงทะเบียน route:** route นี้ไม่ต้องใช้ auth ต้องดูว่าลงทะเบียนนอก `if (auth)` ใน `server/src/app.ts:22-27` เหมือน submit/get-result หรือไม่

## เกณฑ์เสร็จ
- `cd server && bun run verify` เขียว (check → typecheck → lint:deps → test)
- เทส RED ข้างบนทั้งหมดเขียว

## โน้ต
- view ไม่มีการเช็กเจ้าของ เพราะการมี token ถือเป็นสิทธิ์อ่าน และฟังก์ชันโหลดผลถูกเรียกหลังพิสูจน์สิทธิ์นี้แล้วเท่านั้น
- ข้อมูลส่วนตัวกันด้วยการไม่ map ฟิลด์ ไม่ได้กันด้วยการลบฟิลด์ทีหลัง
