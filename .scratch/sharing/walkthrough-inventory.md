# Walkthrough inventory — Epic 4 Sharing (ข้อเท็จจริงจากโค้ด ณ 2026-12-01)

ใช้เป็นแหล่งข้อมูลสำหรับทำ artifact อธิบาย flow ทุกชื่อและตัวเลขมาจากโค้ด, ticket (`.scratch/sharing/issues/00`–`03`) และ `.scratch/sharing/HANDOFF.md`
path ทั้งหมดอยู่ใต้ `server/src/` ถ้าไม่ได้ระบุเป็นอย่างอื่น

## 1) ไฟล์และฟังก์ชันต่อชั้น

| ชั้น | POST /share (S1) | GET /share/{shareToken} (S2) | GET /share/{shareToken}/compare (S3) |
|---|---|---|---|
| ลงทะเบียน (`app.ts`) | `:36` `createShareRoutes(db, createViewerReader(auth))` | `:38` `createShareViewRoutes(db)` | `:40` `createShareCompareRoutes(db, createViewerReader(auth))` |
| route/controller | `sharing/controllers/create-share.controllers.ts` `createShareRoutes` (`:39`), hook `shareRequestHook`, `onError` แปลง JSON เสีย, TODO `:88` | `sharing/controllers/view-share.controllers.ts` `createShareViewRoutes` (`:17`), hook inline, TODO `:53` | `sharing/controllers/compare-share.controllers.ts` `createShareCompareRoutes` (`:40`), hook `compareRequestHook`, TODO `:75` |
| service | `sharing/services/create-share.services.ts` `createShare` (`:33`) | `sharing/services/view-share.services.ts` `viewShare` (`:17`) | `sharing/services/compare-share.services.ts` `compareShare` (`:31`) และ `sharing/services/compatibility-label.ts` `compatibilityLabel` (`:29`, pure) |
| ACL | ไม่มี | `sharing/acl/shared-result-view.ts` `toSharedResultView` (`:16`) | ไม่มี (ตอบแค่ label กับ 2 type) |
| Assessment public/ (`assessment/public/index.ts`) | `findOwnedResult` (`:17`), `createViewerReader` (`:74`), `testResult` (`:11`, FK) | `findResultAfterShareTokenCheck` (`:47`) | `findOwnedResult`, `findResultAfterShareTokenCheck`, `findTypePairFacts` (`:59`), `createViewerReader` |
| repository ฝั่ง Assessment | `assessment/repositories/result-owner.repository.ts` `findResultOwnerById` (`:9`) | `assessment/repositories/shared-result.repository.ts` `findSharedResultById` (`:9`) | `findResultOwnerById`, `findSharedResultById`, `assessment/repositories/type-pair-facts.repository.ts` `findTypePairFactsByTypes` (`:10`) |
| repository ฝั่ง Sharing (`sharing/repositories/share-link.repository.ts`) | `insertShareLinkIfAbsent` (`:11`), `findShareTokenByResultId` (`:37`) | `findResultIdByToken` (`:25`, จุดเดียวที่ cast เป็น `ShareVerifiedResultId`) | `findResultIdByToken` |
| schema | `sharing/schema/create-share.schema.ts`: `CreateShareRequest`, `CreateShareHeaders`, `CreateShareResponse`, `SHARE_OPTIONAL_SESSION_SECURITY` | `sharing/schema/view-share.schema.ts`: `ViewShareParams`, `SharedResultViewResponse` | `sharing/schema/compare-share.schema.ts`: `CompareShareParams`, `CompareShareQuery`, `CompareShareHeaders`, `CompareShareResponse` |
| error | `sharing/schema/errors.ts` (ทุก endpoint) | ← | ← |
| ตาราง | `sharing/repositories/schema.ts` `shareLink` (`:7`), migration `server/drizzle/0008_volatile_phantom_reporter.sql` | ← | ← |

## 2) Call chain จริง

### POST /share
1. `app.ts:36` → `createShareRoutes`
2. zod-openapi validate:
   - header `x-guest-token` (`z.string().min(1).optional()`) ถ้าไม่ผ่านได้ `AUTH_REQUIRED`
   - body `{ resultId: z.uuid() }` (`required: true`) ถ้าไม่ผ่านได้ `INVALID_RESULT_ID`
   - hook อยู่ที่ `create-share.controllers.ts:34-36`
   - body ไม่ใช่ JSON: Hono throw `HTTPException(400)` แล้ว `onError` (`:84`) ตอบ `INVALID_JSON_BODY`
3. `readViewer({ guestToken, headers })` (`:94`) ถ้าได้ `null` ตอบ `400 AUTH_REQUIRED` (`:95`)
   - `createViewerReader`: เรียก `auth.api.getSession` ทุกครั้ง แล้วดู guest token ก่อน จากนั้นค่อย session user
4. `createShare` แล้ว `findOwnedResult` (ห่อ `isOwner` ที่ `assessment/public/index.ts:23`) ถ้าไม่พบ throw `ShareResultNotFoundError` (`create-share.services.ts:39`) แล้วได้ `404 RESULT_NOT_FOUND` (`controllers:102`)
5. `insertShareLinkIfAbsent(owned.id, crypto.randomUUID())`
   - ถ้าได้ token คืน `created: true` และตอบ `201` (`services:42`)
   - ถ้าไม่ได้ ให้ `findShareTokenByResultId` คืน `created: false` และตอบ `200` ถ้าหาไม่เจอ throw แล้วได้ 500 (`services:47-48`)
6. response คือ `{ shareToken }`

### GET /share/{shareToken}
1. `app.ts:38` → `createShareViewRoutes(db)` ไม่มีตัวอ่านตัวตน ไม่มี header schema และไม่มี `security`
2. validate param `shareToken: z.uuid()` ถ้าไม่ผ่านได้ `400 INVALID_SHARE_TOKEN` (`view-share.controllers.ts:47`)
3. `viewShare`:
   - เรียก `findResultIdByToken` ถ้าไม่พบ throw `ShareNotFoundError` (`view-share.services.ts:19`) แล้วได้ `404 SHARE_NOT_FOUND` (`controllers:60`)
   - เรียก `findResultAfterShareTokenCheck(db, ShareVerifiedResultId)` ถ้าได้ `undefined` throw แล้วได้ 500 (`services:24-25`)
   - เรียก `toSharedResultView` (allowlist)
4. response คือ `{ mbtiType, character: { name, imageUrl, description }, house, goldenPair }`

### GET /share/{shareToken}/compare?myResultId=
1. `app.ts:40` → `createShareCompareRoutes`
2. validate ตามลำดับเฟรมเวิร์ก (`compareRequestHook`, `compare-share.controllers.ts:34-37`):
   - query `myResultId` ผิดได้ `INVALID_RESULT_ID`
   - param `shareToken` ผิดได้ `INVALID_SHARE_TOKEN`
   - header ผิดได้ `AUTH_REQUIRED`
3. `readViewer` (`:82`) แล้วเรียก `compareShare`:
   1. ถ้าไม่มี viewer throw `CompareAuthRequiredError` (`services:37`) แล้วได้ `400 AUTH_REQUIRED`
   2. `findResultIdByToken` ถ้าไม่พบ throw `ShareNotFoundError` (`:40`) แล้วได้ `404 SHARE_NOT_FOUND`
   3. `findOwnedResult(myResultId, viewer)` ถ้าไม่พบ throw `ShareResultNotFoundError` (`:44`) แล้วได้ `404 RESULT_NOT_FOUND`
   4. `findResultAfterShareTokenCheck(theirResultId)` ถ้าไม่พบได้ 500 (`:48`)
   5. `findTypePairFacts(mine.mbtiType, theirs.mbtiType)` ถ้าไม่พบได้ 500 (`:52`)
   6. `compatibilityLabel(...)`
4. response คือ `{ label, myType, theirType }`

## 3) ค่าคงที่

### status และ error (body รูป `{ error: { code, message } }` จาก `sharing/schema/errors.ts`)
| กรณี | status | code | message |
|---|---|---|---|
| สร้างลิงก์ใหม่ | 201 | – | – |
| ลิงก์มีอยู่แล้ว / เปิดลิงก์ / compare สำเร็จ | 200 | – | – |
| resultId หรือ myResultId หายหรือไม่ใช่ UUID | 400 | `INVALID_RESULT_ID` | resultId must be a valid UUID |
| body ไม่ใช่ JSON (POST /share) | 400 | `INVALID_RESULT_ID` | Request body must be valid JSON |
| shareToken ไม่ใช่ UUID | 400 | `INVALID_SHARE_TOKEN` | shareToken must be a valid UUID |
| ไม่มี proof หรือ X-Guest-Token ว่าง | 400 | `AUTH_REQUIRED` | X-Guest-Token header is required |
| token ไม่มีลิงก์ | 404 | `SHARE_NOT_FOUND` | Share link not found |
| ไม่มีผล หรือไม่ใช่เจ้าของ | 404 | `RESULT_NOT_FOUND` | Result not found |
| เหตุที่ไม่ควรเกิด | 500 | `INTERNAL_SERVER_ERROR` | An unexpected error occurred (`server/src/errors.ts`) |
| Content-Type ไม่ใช่ JSON (POST /share) | 415 | – | Unsupported Media Type จาก zod-openapi (known gap) |

### token และ label
- shareToken: `crypto.randomUUID()` เก็บใน `share_link.token` (uuid UNIQUE)
- guest token: `crypto.randomUUID()` จาก POST /test/submit
- label ทั้ง 5 รหัสตามลำดับตัดสิน: `SAME_TYPE` → `GOLDEN_PAIR` → `COMPATIBLE` / `CHALLENGING` (ตาราง) → `NEUTRAL` (`COMPATIBILITY_LABELS` ใน `compatibility-label.ts`)
- ครบ 256 คู่ (seed): `SAME_TYPE` 16, `GOLDEN_PAIR` 16, `COMPATIBLE` 32, `CHALLENGING` 64, `NEUTRAL` 128
- ตัวอย่างจริงจากฐาน test: `findTypePairFactsByTypes(ENFP, ISTJ)` ได้ `{ goldenPair: "INFJ", kind: "challenging" }` ดังนั้น label คือ `CHALLENGING`
- ตัวอย่างที่เทส HTTP ใช้: ENFP/INFJ = `GOLDEN_PAIR`, ENFP/INFP = `COMPATIBLE`, ENFP/ISTJ = `CHALLENGING`, ENFP/ENTP = `NEUTRAL`, ENFP/ENFP = `SAME_TYPE`

## 4) SQL จริง
**get-or-create (S1)** ได้จาก Drizzle `.toSQL()` ส่วนลำดับ insert แล้วค่อย select มาจาก `createShare` (เทส race ยืนยันว่า insert ตัวที่สองรอ):
```sql
insert into "share_link" ("id", "result_id", "token", "created_at") values (default, $1, $2, default) on conflict ("result_id") do nothing returning "token"
select "token" from "share_link" where "share_link"."result_id" = $1
```

**ผลของลิงก์ 6 คอลัมน์ (S2)** ดักจาก drizzle logger ได้ 1 query:
```sql
select "test_result"."mbti_type", "character"."name", "character"."image_url", "character"."description", "mbti_type_info"."house", "mbti_type_info"."golden_pair_type" from "test_result" inner join "character" on "character"."id" = "test_result"."matched_character_id" inner join "mbti_type_info" on "mbti_type_info"."type_code" = "test_result"."mbti_type" where "test_result"."id" = $1
```

**pair facts (S3)** ดักจาก drizzle logger ได้ 1 query:
```sql
select "mbti_type_info"."golden_pair_type", "mbti_type_compatibility"."kind" from "mbti_type_info" left join "mbti_type_compatibility" on ("mbti_type_compatibility"."type_code" = "mbti_type_info"."type_code" and "mbti_type_compatibility"."other_type" = $1) where "mbti_type_info"."type_code" = $2
```

## 5) Mutation ที่ทำตลอด S0-S3 (ทุกตัวย้อนกลับแล้ว ยืนยันด้วย sha256 และ `git grep --untracked MUTATION`)
| ใบ | mutation | แดงที่ | พิสูจน์ว่า |
|---|---|---|---|
| S0 | ใส่ข้อยกเว้น `acl/` กลับ | canary (ข) | กฎจับ `sharing/acl → assessment/services` ได้จริง |
| S0 | ห้าม `public/` ด้วย | canary (ก) + control อีก 3 | ทาง public/ ยังเปิดอยู่จริง |
| S1 | `findOwnedResult` คืน `{ id }` เสมอ | AC4 (404) + public.test | 404 มาจากการเช็กเจ้าของ |
| S1 | ตัด `onConflictDoNothing` | AC2, AC3, AC5, AC8 | UNIQUE + ON CONFLICT ทำให้ได้ลิงก์เดิม |
| S1 | `createViewerReader` คืน `null` เสมอ | 10 เทสที่เจ้าของเข้าถึงได้ | ตัวอ่านตัวตนถูกใช้จริง |
| S1 (race) | A: ตัด ON CONFLICT | `create-share.race.test.ts:82` | insert รอ transaction ที่ยังไม่ commit แล้วได้ลิงก์เดิม ไม่ใช่ error |
| S1 (race) | B: ตอบ `created: true` เสมอ | `create-share.race.test.ts:82` | แยก 201/200 จากจำนวนแถวที่ insert ได้ |
| S2 | ACL ใช้ `{ ...source }` | เทส sentinel + เทส object ใหม่ | ACL เลือกฟิลด์ทีละตัว |
| S2 | repository select `createdAt` เกิน | แค่ public.test (endpoint ยังเขียว) | ชั้น public/ กับ ACL กันรั่วได้อิสระกัน |
| S2 | `findResultIdByToken` ไม่เทียบ token | เทส 404 ใน share-view | lookup ใช้ token จริง (H4 net จับไม่ได้ เพราะไม่มีแถว share_link) |
| S2 แก้เล็ก | join character กลับเป็น `mbti_type` | เทส matched character | หน้า Share ใช้ `matched_character_id` |
| S3 | GOLDEN_PAIR มาก่อน SAME_TYPE | เทสลำดับสังเคราะห์ 1 ข้อ | ลำดับตัดสินถูกล็อก (เทส 256 คู่จับไม่ได้) |
| S3 | ตารางมาก่อน GOLDEN_PAIR | เทสลำดับสังเคราะห์ 1 ข้อ | ← |
| S3 | `findOwnedResult` ไม่เช็กเจ้าของ | API1 compare + public.test + H4 (guest และ user) | API1 ของ myResultId |
| S3 | ใส่ `myResultId` ใน response | AC1 ×5, AC7, AC8 (แดงที่ `Object.keys`) | response มีแค่ 3 key |
| S3 | เช็กเจ้าของก่อนหา token | AC11 "token before the owner check" | ลำดับ token ก่อนเจ้าของ |
| S3 | เพิ่ม cast ใน `view-share.services.ts` | `share-verified-cast.test.ts` (บอกชื่อไฟล์) | cast มีได้จุดเดียว |

## 6) จุดตัดสินใจสำหรับ callout
- **ON CONFLICT แทนเช็กก่อนสร้าง:** สอง request พร้อมกันได้ลิงก์เดียว ไม่มี window ระหว่างเช็กกับเขียน
- **404 เดียวสำหรับ "ไม่มี" และ "ไม่ใช่ของคุณ" (API1):** ผู้โจมตีแยกไม่ได้ว่า id มีอยู่จริงหรือไม่
- **public/ + ACL allowlist:** สองชั้นที่กันรั่วได้เองโดยไม่พึ่งกัน (พิสูจน์ด้วย mutation) และ `c.json` ไม่ตัดฟิลด์ตาม schema
- **branded type แทนกฎรายชื่อผู้เรียก:** สิ่งที่ต้องกันคือ "id ที่ไม่ได้มาจาก token" ซึ่งเกิดได้ทางเดียวคือการ cast จึงล็อกจุด cast แทนการล็อกผู้เรียก
- **ฉีดตัวอ่านตัวตนจาก `app.ts`:** Sharing ไม่ import identity แต่ใช้ logic เดียวกับ GET /results
- **join `matched_character_id`:** ผู้เยี่ยมชมเห็นตัวละครเดียวกับเจ้าของ แม้วันหน้าการจับคู่จะไม่ผูกกับ type
- **ลำดับ validation ตามเฟรมเวิร์ก:** ไม่ฝืน zod-openapi แต่ล็อกพฤติกรรมจริงด้วยเทส
- **label เป็นฟังก์ชัน pure ฝั่ง Sharing:** เทสครบ 256 คู่ได้โดยไม่ต้องใช้ DB ส่วน Assessment ส่งแค่ข้อมูลดิบ
- **FK RESTRICT:** ผลที่มีลิงก์ลบไม่ได้โดยไม่ตั้งใจ (ต้องคิดใหม่เมื่อมีฟีเจอร์ลบ)
