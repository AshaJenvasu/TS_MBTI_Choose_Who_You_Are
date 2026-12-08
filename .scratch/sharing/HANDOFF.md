# HANDOFF — sharing (Epic 4 / Sharing & Compare)

## Session 2026-12-01 — S0 กฎ boundary + S1 POST /share (GREEN)

### สถานะ
- Tickets: `.scratch/sharing/issues/00`–`03`
  - S0 `00-sharing-boundary-rule.md`: เสร็จ ผู้ใช้ commit แล้ว
  - S1 `01-share-create-endpoint.md`: เสร็จ ผู้ใช้ commit แล้ว (`8019041`)
  - S2 `02-share-view-endpoint.md`: เสร็จ ผู้ใช้ commit แล้ว (`99ea35f`)
  - S3 `03-share-compare-endpoint.md`: เสร็จ ผู้ใช้ commit แล้ว (`a676db5`)
  - ปิด Epic (เอกสาร + ERD): ทำแล้ว **ยังไม่ commit** (ดูหัวข้อ "ปิด Epic 4" ท้ายไฟล์)
- `cd server && bun run verify` เขียว: check, typecheck, lint:deps (101 modules, 306 dependencies) และ test 22 ไฟล์ 410 เทส

### S0 (กฎ dependency-cruiser)
- กฎ `sharing-to-assessment-only-via-public`: ทุกไฟล์ใน `src/sharing/` (รวม `acl/`) import `src/assessment/` ได้เฉพาะ `src/assessment/public/`
- canary (ก)(ข)(ค) อยู่ใน `server/src/dependency-rules.test.ts`
- mutation: ใส่ข้อยกเว้น `acl/` กลับ ทำให้ (ข) แดง และห้าม `public/` ทำให้ (ก) แดง ย้อนกลับครบ (sha256 ตรง)

### S1 ไฟล์
- ใหม่:
  - `server/src/sharing/repositories/schema.ts`: `share_link` (FK ผ่าน `testResult` จาก public/)
  - `server/src/sharing/repositories/share-link.repository.ts`: `insertShareLinkIfAbsent` (ON CONFLICT DO NOTHING) และ `findShareTokenByResultId`
  - `server/src/sharing/services/create-share.services.ts`: `createShare`, type `ShareViewer` / `ReadViewer`, `ShareResultNotFoundError`
  - `server/src/sharing/schema/create-share.schema.ts`: request/header/response + `SHARE_OPTIONAL_SESSION_SECURITY`
  - `server/src/sharing/controllers/create-share.controllers.ts`: `createShareRoutes(db, readViewer)`, hook, onError ของ JSON เสีย และ `TODO(security-debt)` SD-1
  - `server/src/assessment/repositories/result-owner.repository.ts`: `findResultOwnerById` (อ่านแค่ id + คอลัมน์เจ้าของ)
  - `server/drizzle/0008_volatile_phantom_reporter.sql` + `meta/0008_snapshot.json`: สร้างแค่ `share_link`
- แก้:
  - `server/src/assessment/public/index.ts`: แทน stub ด้วย `findOwnedResult`, `createViewerReader`, `testResult`
  - `server/src/assessment/services/get-result.services.ts`: เพิ่มแค่ `export` ให้ `isOwner` + doc comment พฤติกรรมเดิมไม่เปลี่ยน
  - `server/src/sharing/schema/errors.ts`: body 6 ตัว (รวม `INVALID_JSON_BODY`) + response schema 2 ตัว
  - `server/src/app.ts`: `createShareRoutes(db, createViewerReader(auth))` นอก `if (auth)`
  - `server/drizzle.config.ts`: เพิ่มไฟล์สคีมาของ Sharing
  - `server/drizzle/meta/_journal.json`: generate
  - `server/src/db/testing/test-database.ts`: `clearTestData` ลบ `share_link` ก่อน `test_result`
- เทสที่แก้:
  - `server/src/db/testing/test-database.test.ts`: เพิ่ม `delete from share_link` ในลำดับที่คาด
  - `server/src/share-create.test.ts`: เพิ่มเทสลำดับ validation, JSON เสีย และตัวนับ connection ของ AC3
  - `server/src/sharing/schema/errors.test.ts`: เพิ่ม `INVALID_JSON_BODY`

### พฤติกรรมที่ล็อกแล้ว
- `X-Guest-Token` ว่าง + `resultId` ผิด ได้ `400 AUTH_REQUIRED` (zod-openapi ตรวจ header ก่อน body)
- body ไม่ใช่ JSON ได้ `400 { error: { code: "INVALID_RESULT_ID", message: "Request body must be valid JSON" } }`
- known gap: `Content-Type` ไม่ใช่ JSON ได้ 415 จาก zod-openapi ปล่อยไว้เหมือน submit

### Mutation (S1) ย้อนกลับครบ (sha256 ตรง และ `git grep --untracked MUTATION` ไม่เจอ)
1. `findOwnedResult` คืน `{ id }` เสมอ: แดง 2 ข้อ (share-create AC4 ได้ 201 แทน 404 และ public.test "not the owner")
2. ตัด `onConflictDoNothing`: แดง 4 ข้อ (AC2, AC3 ได้ `[201, 500]`, AC5, AC8)
3. `createViewerReader` คืน `null` เสมอ: แดง 10 ข้อ (ทุกเทสที่เจ้าของเข้าถึงได้ + AC4 + reader 2 ข้อ)

### AC3 (พร้อมกัน)
- เทสใช้ pool ของแอปเอง แล้วนับ connection ที่ถูกยืมพร้อมกันผ่าน event `acquire`/`release`
- รันทั้งไฟล์ 3 ครั้ง: รอบ 0 ได้ 1 (pool ยังมี connection เดียว) รอบ 1-4 ได้ 2 ทุกครั้ง
- assertion: ค่าสูงสุดทุกรอบต้องเป็น 2 (ยืนยันว่ามีการแข่งจริงอย่างน้อยหนึ่งรอบ)
- ข้อจำกัด: ค่านี้พิสูจน์ว่า 2 request ถือ connection พร้อมกัน แต่ไม่ได้พิสูจน์ว่า INSERT สองตัวชนกันขณะอีกตัวยังไม่ commit ทุกรอบ
- **ปิดช่องนี้แล้วในรอบแก้เล็ก (2026-12-01):** เพิ่ม `server/src/sharing/services/create-share.race.test.ts`
  - transaction A บน connection แยกถือแถว `share_link` ที่ยังไม่ commit ไว้ ทำให้ `createShare` ยัง pending หลัง 300ms (ใช้ `Promise.race`)
  - หลัง `COMMIT` ได้ `{ shareToken: A, created: false }` และมี 1 แถว
  - มี try/finally (`ROLLBACK` + `end()`) และ timeout 15s
  - รันผ่านตั้งแต่ครั้งแรก รัน 3 ครั้งติดผ่านทุกครั้ง (~0.9s)
  - mutation A (ตัด `onConflictDoNothing`): ยัง pending ผ่าน แต่หลัง commit ได้ `{ ok: false, error: "...Failed query: insert ... returning \"token\"" }` แดงที่ `create-share.race.test.ts:82`
  - mutation B (`created: true` เสมอ): แดงที่บรรทัด 82 (`created` ได้ `true` แทน `false`)
  - ย้อนกลับครบ: sha256 ตรง และ `git grep --untracked MUTATION` ไม่เจอ
  - ยังไม่มีเทสกรณี transaction A ROLLBACK

### H4 net (รอบแก้เล็ก 2026-12-01)
- `server/src/error-responses.test.ts`: เพิ่ม 12 เคสของ `POST /share` (INVALID_RESULT_ID ×3, JSON เสีย ×2, AUTH_REQUIRED ×4, RESULT_NOT_FOUND ×3) เพิ่มบรรทัดล้วน ไม่แก้เคสเดิม (`git diff --numstat` = 99 0)
- `bun run verify` เขียว: lint:deps 102 modules / 312 dependencies และเทส 23 ไฟล์ 423 เทส

### S2 GET /share/:shareToken (RED → GREEN 2026-12-01, ยังไม่ commit)
- ตัดสินแล้ว:
  - กันเรียกข้าม share token ด้วยชื่อ + branded type `ShareVerifiedResultId` (cast ได้ที่เดียวคือ `findResultIdByToken`)
  - กฎ depcruise ไว้พิจารณาตอน S3
  - ตัดเทส spy (`vi.mock`)
  - เพิ่ม AC6 (ลิงก์ยังใช้ได้หลัง claim)
- ไฟล์ใหม่:
  - `server/src/assessment/repositories/shared-result.repository.ts`: `findSharedResultById` (query เดียว 6 คอลัมน์)
  - `server/src/sharing/acl/shared-result-view.ts`: `toSharedResultView` (allowlist)
  - `server/src/sharing/services/view-share.services.ts`: `viewShare`, `ShareNotFoundError` (id ได้แต่โหลดไม่เจอ → 500)
  - `server/src/sharing/schema/view-share.schema.ts`: `ViewShareParams`, `SharedResultViewResponse`
  - `server/src/sharing/controllers/view-share.controllers.ts`: `createShareViewRoutes(db)` (public, `TODO(security-debt)` SD-1)
- ไฟล์ที่แก้:
  - `server/src/assessment/public/index.ts`: `ShareVerifiedResultId`, `SharedResultData`, `findResultAfterShareTokenCheck`
  - `server/src/sharing/repositories/share-link.repository.ts`: เพิ่ม `findResultIdByToken`
  - `server/src/sharing/schema/errors.ts`: เพิ่ม `InvalidShareTokenResponse`, `ShareNotFoundResponse`
  - `server/src/app.ts`: ลงทะเบียนนอก `if (auth)`
- เทส:
  - `server/src/share-view.test.ts`: AC1 ×2, AC2, AC4 ×2, AC6, OpenAPI
  - `server/src/sharing/acl/shared-result-view.test.ts`: AC3 ×3
  - `server/src/assessment/public/public.test.ts`: export + 2 เทสของฟังก์ชันใหม่ ใช้ helper `asShareVerified` ตัวเดียว
  - `server/src/error-responses.test.ts`: describe ใหม่ 4 เคส
- Mutation (ย้อนกลับครบ sha256 ตรง และ `git grep --untracked MUTATION` ไม่เจอ):
  1. ACL `{ ...source }`: แดง 2 ข้อ (sentinel และ object ใหม่)
  2. repository select `createdAt` เกิน: แดงแค่ public.test (5 keys) ส่วนเทส endpoint เขียวทั้งหมด แปลว่า ACL กรองได้อิสระจากชั้น repository
  3. `findResultIdByToken` ไม่เทียบ token: แดงที่เทส 404 ใน share-view (ได้ 200) ส่วนเคส 404 ใน H4 net ยังเขียว เพราะไฟล์นั้นไม่มีแถว `share_link`
- `bun run verify` เขียว: lint:deps 109 modules / 340 dependencies และเทส 25 ไฟล์ 439 เทส

### S3 GET /share/:shareToken/compare (RED → GREEN 2026-12-01, ยังไม่ commit)
- ตัดสินแล้ว:
  - ลำดับตรวจตามเฟรมเวิร์ก (query → param → header แล้วจึงเข้า handler: proof → token → เจ้าของ) ถ้า `myResultId` และ `shareToken` ผิดทั้งคู่ได้ `INVALID_RESULT_ID`
  - ใช้ `findResultAfterShareTokenCheck` เดิมเอา `mbtiType` ของอีกฝั่ง
  - `findOwnedResult` คืน `{ id, mbtiType }`
  - ไม่ทำกฎ depcruise แต่มีเทสล็อกจุด cast แทน
- ไฟล์ใหม่:
  - `server/src/assessment/repositories/type-pair-facts.repository.ts`: `findTypePairFactsByTypes` (1 query: `mbti_type_info` left join `mbti_type_compatibility`)
  - `server/src/sharing/services/compare-share.services.ts`: `compareShare`, `CompareAuthRequiredError`
  - `server/src/sharing/schema/compare-share.schema.ts`: params, query, headers และ response ที่ `label` เป็น enum
  - `server/src/sharing/controllers/compare-share.controllers.ts`: `createShareCompareRoutes(db, readViewer)` + hook query/param/header + `TODO(security-debt)` SD-1
  - `server/src/share-verified-cast.test.ts`: สแกน `src/` (ไม่นับเทส) ให้ cast เป็น `ShareVerifiedResultId` มีได้แค่ใน `sharing/repositories/share-link.repository.ts`
- ไฟล์ที่แก้:
  - `server/src/assessment/repositories/result-owner.repository.ts`: เพิ่ม `mbtiType`
  - `server/src/assessment/public/index.ts`: `findOwnedResult` คืน `mbtiType` และ `findTypePairFacts` ตัวจริง
  - `server/src/sharing/services/compatibility-label.ts`: ตัวจริง (pure) + `COMPATIBILITY_LABELS`
  - `server/src/sharing/schema/errors.ts`: เพิ่ม `InvalidCompareRequestResponse` และ `CompareNotFoundResponse`
  - `server/src/app.ts`
- เทส (จากรอบ RED):
  - `server/src/compatibility-label.test.ts`
  - `server/src/share-compare.test.ts`
  - `public.test.ts`: `findTypePairFacts` และ S1 คาดหวัง `{ id, mbtiType }`
  - `error-responses.test.ts`: describe ใหม่ 13 เคส
- Mutation (ย้อนกลับครบ sha256 ตรง และ `git grep --untracked MUTATION` ไม่เจอ):
  1. GOLDEN_PAIR มาก่อน SAME_TYPE: แดง 1 ข้อ (เทสลำดับสังเคราะห์)
  1b. ตารางมาก่อน GOLDEN_PAIR: แดง 1 ข้อ (เทสลำดับสังเคราะห์) ทั้ง 1 และ 1b ไม่มีผลกับเทส 256 คู่หรือ HTTP เพราะใน seed จริงไม่มี type ไหนเป็น golden pair ของตัวเอง และ golden pair ไม่อยู่ในตาราง
  2. `findOwnedResult` ไม่เช็กเจ้าของ: แดง 4 ข้อ (API1 ของ compare, public.test และ H4 ทั้งกรณี guest token ผิดและผลของ Bob)
  3. ใส่ `myResultId` ใน response: แดง 7 ข้อ แต่เทส AC8 แดงที่ `Object.keys` ก่อนถึงการค้นสตริง
  4. เช็กเจ้าของก่อนหา token: แดง 1 ข้อ (AC11 "token before the owner check") H4 net ไม่มีเคสนี้
  5. เพิ่ม cast ใน `view-share.services.ts`: เทสล็อกแดง ข้อความบอกชื่อไฟล์
- `bun run verify` เขียว: lint:deps 117 modules / 377 dependencies และเทส 28 ไฟล์ 485 เทส

### ความเสี่ยง: seed ของฐาน test
- `seedReferenceData` (`server/src/assessment/repositories/seed-reference-data.ts:13-18`) ใช้ `onConflictDoNothing` จึงไม่อัปเดตแถวเดิม
- ถ้าวันหน้าแก้ seed ให้ `kind` ของคู่เดิมเปลี่ยน (PK คือ `(type_code, other_type)`) หรือเปลี่ยน golden pair ฐาน `mbti_test` ที่มีอยู่แล้วจะยังเป็นค่าเก่า
  - เทส pure (อ่าน `seed-data.ts`) จะเห็นค่าใหม่ ส่วนเทส integration หรือ HTTP จะเห็นค่าเก่า
- วันนี้ (2026-12-01) ตรวจแล้วตรงกันทุกแถว (96/96 และ golden 16/16)
- ถ้าแก้ seed ต้อง drop หรือ recreate ฐาน `mbti_test` เอง หรือทำเทสเทียบฐาน test กับ seed (ยังไม่มี)

### ขั้นต่อไป
- ผู้ใช้ commit S3
- ปิด Epic 4: ดูรายการค้างในรายงานรอบ S3 GREEN (ADR, ERD/schema doc, หนี้ rate-limit, เทสที่ยังขาด)
- ประเด็นค้าง:
  - ADR-001 ยังเรียกความสัมพันธ์นี้ว่า ACL
  - `generate-erd.ts` ทำตอนปิด Epic
  - ~~S2 join `character` ด้วย `mbti_type`~~ แก้แล้ว (S2 แก้เล็ก 2026-12-01): `shared-result.repository.ts` join `character.id = test_result.matched_character_id` เหมือน GET /results
    - RED: ผล ENFP ที่ `matched_character_id` ชี้ไปตัวละครของ ISTJ (ไม่ติด FK/constraint) หน้า share แสดง "Type ENFP Placeholder" แทน "Type ISTJ Placeholder"
    - GREEN แล้ว SQL ยังเป็น 1 query 6 คอลัมน์
    - mutation (join กลับเป็น `mbti_type`) ทำให้เทสใหม่แดง ย้อนกลับแล้ว sha256 ตรง และ `git grep --untracked MUTATION` ไม่เจอ

### ปิด Epic 4: เอกสารและ ERD (2026-12-01, ยังไม่ commit)
- ใหม่:
  - `docs/adr/006-sharing-share-link-and-compare.md`
  - `.scratch/sharing/walkthrough-inventory.md` (ข้อเท็จจริงสำหรับทำ artifact อธิบาย flow)
- แก้:
  - `docs/adr/001-architecture-style.md`: หมายเหตุท้ายไฟล์ ชี้ไป public/ และ ADR-006
  - `server/src/db/generate-erd.ts`: import สคีมาของ Sharing
  - `docs/schema.dbml`: เพิ่ม `share_link` + FK restrict (รันแค่ `bun run src/db/generate-erd.ts --no-open` ไม่ได้รัน drizzle)
  - `.claude/CLAUDE.md`: CURRENT FEATURE และ LATEST EVENT FLOW
  - คอมเมนต์ "DO NOT DELETE" ในเทส AC2 ของ `server/src/compatibility-label.test.ts`
  - หมายเหตุ "UPDATE 1 ธ.ค. 2026" ท้าย `.scratch/dependency-rules/HANDOFF.md` และ `.scratch/submit-test/HANDOFF.md`
- ไม่ได้ทำ: `docs/architecture.md` เป็นกราฟ mermaid ที่สร้างจาก dependency graph (ไม่มีหัวข้อหรือข้อความ) ล่าสุดอยู่ที่ commit `a4d9b8b` และยังไม่มี Sharing รอผู้ใช้เลือกทาง
- `bun run verify` เขียว: lint:deps 117 modules / 378 dependencies และเทส 28 ไฟล์ 485 เทส
- ถัดไป: รีวิวโค้ดและความปลอดภัยของ backend ทั้งหมด (รวม 415 ของ POST /test/submit และ POST /share และหนี้ rate-limit SD-1)

### ปิด session 2026-12-01 (เพิ่มเติมหลังปิด Epic)
- ADR-006 แก้ 3 รอบ: ลบเลขบรรทัดของ node_modules, ติดป้ายสถานะหลักฐาน "(วิเคราะห์/สังเกต — ยังไม่ได้ทดสอบ)" ให้ข้อที่ยังไม่มีเทส, mutation 2 ของ S2 ใช้ป้าย "(รัน mutation 1 ครั้งตอน S2 GREEN แล้วย้อนกลับ ไม่มีเทสถาวร)", ข้อ "เช็กก่อนแล้วค่อยสร้าง" เขียนใหม่โดยไม่อ้าง mutation A, 415 ไม่มีเทสล็อก (grep แล้ว)
- `bun run verify` เขียว: 28 ไฟล์ 485 เทส
- ชุดปิด Epic ผู้ใช้ commit แล้ว (`40512a6`) ที่ยังไม่ commit มีแค่หัวข้อนี้ใน HANDOFF
- ค้าง:
  - `docs/architecture.md` (ตัดสินแล้ว) 8 ธ.ค.: เขียนทับด้วยภาพตอนรัน · กราฟ dependency generate ใหม่เมื่อต้องการ
  - หนี้เข้ารีวิวข้อ ②: เทส race เก็บแค่ `String(error)` ไม่มี `error.cause.code` จึงยืนยันไม่ได้ว่า mutation A ล้มด้วย unique violation
  - ข้อมูลความเข้ากันใน `seed-data.ts` เป็นกฎ placeholder (TODO รอ content design จริง) ไม่พบแหล่งอ้างอิงใน repo เทสล็อกแค่จำนวนรวม ความสมมาตร และคู่ตัวอย่าง ไม่ได้ล็อกรายการครบ 16 type
- ถัดไป: รีวิวโค้ดและความปลอดภัยของ backend ทั้งหมด (415, rate-limit SD-1)
