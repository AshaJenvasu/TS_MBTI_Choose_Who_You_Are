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
7. **ไม่ใช้แคชใน Epic นี้:** controller ติด `TODO(security-debt)` เรื่อง rate-limit (OWASP API4) ตามรูปแบบจริงของ S1 (`create-share.controllers.ts:88` ต่อท้ายด้วย `SD-1`)
9. **รูปแบบ error:**
   - `shareToken` ไม่ใช่ UUID = `400 INVALID_SHARE_TOKEN`
   - `shareToken` รูปแบบถูกแต่ไม่มีจริง = `404 SHARE_NOT_FOUND`
   - body มาจาก `src/sharing/schema/errors.ts` ของ Sharing เอง (S1)
11. **กฎ import:** ทุกไฟล์ใน `src/sharing/` (รวม `acl/`) import จาก `src/assessment/` ได้เฉพาะ `src/assessment/public/` (กฎ `sharing-to-assessment-only-via-public` จาก S1)
12. **public/ เพิ่มในใบนี้:** `findResultAfterShareTokenCheck(db, resultId: ShareVerifiedResultId)` เป็นฟังก์ชันโหลดผลโดยไม่เช็กเจ้าของ
    - คืน `SharedResultData = { mbtiType, character: { name, imageUrl, description }, house, goldenPair }`
    - อ่านจาก query เดียวที่ select แค่ 6 ค่านี้ ไม่เรียก `getResult` และไม่ใช้แคช
    - **join ของ `character` (ตัดสิน 2026-12-01):** `character.id = test_result.matched_character_id` เหมือน `GET /results/:resultId` (`get-result.repository.ts:24`)
      - เหตุผล: หน้า Share ต้องแสดงตัวละครตัวเดียวกับที่เจ้าของเห็นเสมอ แม้วันหน้าการจับคู่จะไม่ผูกกับ type
      - `house` และ `goldenPair` ยัง join `mbti_type_info.type_code = test_result.mbti_type` เหมือนของเดิม (`:25`)
      - มีเทสล็อกไว้ใน `share-view.test.ts` ("AC1 the character is the result's matched character")
    - **กันการเรียกข้าม share token (ตัดสินแล้ว: ตัวเลือก A = ชื่อ + branded type):**
      - public/ export เฉพาะ type `ShareVerifiedResultId = string & { readonly __brand }`
      - ที่เดียวที่ cast เป็น type นี้คือ `findResultIdByToken` ใน `sharing/repositories/share-link.repository.ts` (id มาจากแถว `share_link` ที่หาเจอด้วย token)
      - ทำให้ "token ไม่พบแล้วยังเรียกฟังก์ชันโหลด" เกิดไม่ได้ตั้งแต่ compile
      - กฎ depcruise ที่ล็อกว่าใคร import ฟังก์ชันนี้ได้ ยังไม่ทำ ไว้พิจารณาตอน S3 ซึ่งเป็นผู้เรียกที่สองที่ถูกต้อง
14. **ACL อยู่ที่ `src/sharing/acl/shared-result-view.ts`:** `toSharedResultView` สร้าง object ใหม่ทีละฟิลด์ (allowlist) ห้าม spread หรือ omit เพราะ `c.json` ไม่ตัดฟิลด์ตาม response schema
15. **ผู้เยี่ยมชมไม่มีตัวตน:** `createShareViewRoutes(db)` ไม่รับ `readViewer` ไม่มี header schema และไม่มี `security` ดังนั้น credential ที่ส่งมาจะถูกเมินทั้งหมด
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
  - (ตัดแล้ว) เทส spy ที่ยืนยันว่า "ฟังก์ชันโหลดไม่ถูกเรียก" ไม่ทำ เพราะ branded type ทำให้กรณีนี้เกิดไม่ได้ตั้งแต่ compile และไม่เปิด pattern `vi.mock` ใหม่ ยังคงเทส 404 ไว้
- **AC5 security-debt**
  - Then controller ติด `TODO(security-debt)` เรื่อง rate-limit
- **AC6 ลิงก์ยังใช้ได้หลัง claim** (เพิ่ม 2026-12-01)
  - Given ลิงก์ของผล guest
  - When ผลถูก claim เข้าบัญชี (`POST /results/:resultId/claim`)
  - Then `GET /share/{shareToken}` เดิมยังได้ `200` และ body เดิมทุกตัวอักษร เพราะลิงก์ผูกกับผล ไม่ได้ผูกกับเจ้าของ

## Backend Layer Breakdown
- Assessment:
  - repository ใหม่ที่ select 6 ค่า
  - public/ ได้ `findResultAfterShareTokenCheck` + type `ShareVerifiedResultId` / `SharedResultData` (ข้อตัดสินใจ 12)
- Sharing repository: `findResultIdByToken(db, token): Promise<ShareVerifiedResultId | undefined>` เป็นที่เดียวที่ cast
- Sharing ACL (`sharing/acl/`): `toSharedResultView` เลือกทีละฟิลด์ (ข้อตัดสินใจ 14)
- Sharing schema:
  - schema ของ SharedResultView (ข้อตัดสินใจ 13)
  - zod response schema ของ `SHARE_NOT_FOUND` / `INVALID_SHARE_TOKEN`
- Service: token → `findResultIdByToken` → ถ้าไม่พบได้ `404 SHARE_NOT_FOUND` → ถ้าพบเรียก `findResultAfterShareTokenCheck` → ACL
  - ถ้าได้ id แต่โหลดผลไม่เจอ (ไม่ควรเกิด) ให้ throw แล้วได้ 500 ห้ามตอบ 404 ที่หลอกว่าลิงก์ไม่มี
- Route:
  - `GET /share/{shareToken}` (public) + Zod schema
  - hook ที่แปลง param ผิดเป็น `400 INVALID_SHARE_TOKEN`
  - document responses แบบเดียวกับ `/share` ของ S1 (200/400/404/500)
  - `TODO(security-debt)` วางเหนือ `return routes.openapi(`
- `app.ts`: ลงทะเบียนนอก `if (auth)` เหมือน share routes ของ S1

รูปแบบ TODO ให้ตรงกับของจริงใน S1:
```ts
// TODO(security-debt): OWASP API4 — ยังไม่มี rate limit ของ GET /share/:shareToken (ทำพร้อม Cloudflare Rate Limiting ของ submit ก่อน deploy จริง, SD-1)
```

## OWASP
| ข้อ | ความเสี่ยง | ครอบด้วย |
|---|---|---|
| API3 | view รั่วข้อมูลส่วนตัวหรือ id ภายใน | AC2: ไม่มีฟิลด์ต้องห้าม / AC3: เลือกทีละฟิลด์ |
| API4 | ไม่มี rate-limit (endpoint public) | หนี้ตาม SD-1 (backlog Epic 5): `TODO(security-debt)` ใน controller |

## แผนเทส RED (เขียนก่อนโค้ด)
- `server/src/share-view.test.ts` (เทส HTTP วางที่ `src/` เพราะเคส "session ของคนอื่น" ต้องใช้ fake-google ของ identity):
  - AC1: body ทั้งก้อนเทียบกับ GET /results, allowlist ของ keys และ credential ของผู้เยี่ยมชมถูกเมิน
  - AC2: ค้นสตริงต้องห้ามทั้ง body
  - AC4: 400 และ 404
  - AC6: หลัง claim ได้ body เดิม
  - OpenAPI: เป็น public, 200/400/404/500 และ schema 200 ตาม allowlist
- `server/src/sharing/acl/shared-result-view.test.ts`: AC3 (allowlist, sentinel, object ใหม่)
- `server/src/assessment/public/public.test.ts`: export ของ public/ และ `findResultAfterShareTokenCheck` คืนแค่ 4 keys
- `server/src/error-responses.test.ts` (H4 net): 400 ×2 และ 404 ×2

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
ข้อที่เคยค้างได้ข้อสรุปแล้วทั้งหมด (2026-12-01):
- **ฟังก์ชันโหลดผลใช้ repository ใหม่ที่ select 6 ค่า:** ไม่ใช้ `findResultWithTypeInfoById` เพราะตัวนั้นคืนคอลัมน์เจ้าของและคะแนนมาด้วย
- **AC3:** เทสป้อน object ที่มีฟิลด์เกินเข้า `toSharedResultView` ตรงๆ
- **การลงทะเบียน route:** นอก `if (auth)` เหมือน S1

## เกณฑ์เสร็จ
- `cd server && bun run verify` เขียว (check → typecheck → lint:deps → test)
- เทส RED ข้างบนทั้งหมดเขียว

## โน้ต
- view ไม่มีการเช็กเจ้าของ เพราะการมี token ถือเป็นสิทธิ์อ่าน และฟังก์ชันโหลดผลถูกเรียกหลังพิสูจน์สิทธิ์นี้แล้วเท่านั้น
- ข้อมูลส่วนตัวกันด้วยการไม่ map ฟิลด์ ไม่ได้กันด้วยการลบฟิลด์ทีหลัง
