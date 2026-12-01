# HANDOFF — sharing (Epic 4 / Sharing & Compare)

## Session 2026-12-01 — S0 กฎ boundary + S1 POST /share (GREEN)

### สถานะ
- Tickets: `.scratch/sharing/issues/00`–`03`
  - S0 `00-sharing-boundary-rule.md`: เสร็จ ผู้ใช้ commit แล้ว
  - S1 `01-share-create-endpoint.md`: GREEN เสร็จ **ยังไม่ commit** (ผู้ใช้ commit เอง)
  - S2 `02-share-view-endpoint.md` และ S3 `03-share-compare-endpoint.md`: ยังไม่เริ่ม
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

### ขั้นต่อไป
- ผู้ใช้ commit S1
- S2 GET /share/:shareToken: เขียน RED ก่อน (ticket 02)
- ประเด็นค้าง:
  - `error-responses.test.ts` (H4 net) ยังไม่มีเคสของ `/share`
  - ADR-001 ยังเรียกความสัมพันธ์นี้ว่า ACL
  - `generate-erd.ts` ทำตอนปิด Epic
