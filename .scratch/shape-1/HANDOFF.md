# HANDOFF — SHAPE-1 (รูปทรง response ให้สอดคล้องกันก่อนมี Frontend)

## Session 2026-12-02 — รอบ 1 INVENTORY (ปิดแล้ว) + บันทึกการตัดสินใจ

สถานะ: รอบ 1 (อ่านอย่างเดียว) เสร็จ → `.scratch/shape-1/INVENTORY.md` · ผู้ใช้ตัดสินใจ 9 ข้อแล้ว (ข้อ 2) · **ยังไม่ลงมือแก้โค้ดเลย** รอบถัดไป = implement

### 1) เป้าหมาย
ทำรูปทรง response ของทุก endpoint ให้สอดคล้องกันก่อนมี Frontend โดย **ไม่เปลี่ยน DB / seed / logic ธุรกิจ** (เปลี่ยนเฉพาะชื่อ key, ตำแหน่ง field, การแยก description และ schema กลาง)

### 2) การตัดสินใจ 9 ข้อ (ตัดสินแล้ว ห้ามเปิดถกใหม่)
| # | การตัดสินใจ |
|---|---|
| 1 | `house` อยู่ **ระดับบน** ของ response (ข้าง `mbtiType`, `goldenPair`) ไม่ซ้อนใน `character`; ใน `POST /test/submit` เปลี่ยน `goldenPairType` → `goldenPair` ด้วย |
| 2 | key id ของผล = **`resultId` ทุกที่** (item ของ list และ claim เปลี่ยนจาก `id` → `resultId`) |
| 3 | `GET /results/:id` **ไม่เพิ่ม** `resultId` ใน response |
| 4 | Zod schema `Character` นิยาม **ครั้งเดียว** เป็นชิ้นส่วนกลาง; list/claim ใช้ `.pick({ name, imageUrl })` |
| 5 | `description` **แยกเป็น `tagline` + `body` ที่ชั้น response** (แยกใน service จาก `"tagline\n\nbody"` ที่เก็บใน DB) ไม่แตะ DB/seed; ชื่อฟิลด์ `tagline` และ `body`; list/claim ไม่มี description จึงไม่กระทบ |
| 6 | `House` (enum 4 บ้าน) นิยาม **ครั้งเดียว** เป็นชิ้นส่วนกลาง ทุก endpoint ที่ส่ง `house` ชี้มาที่ตัวเดียว |
| 7 | `compatibleTypes` **คงเป็น array** (ไม่แก้); `challengingTypes` ไม่เกี่ยว |
| 8 | list/claim **คงเบาเหมือนเดิม** ไม่เพิ่ม `house` |
| 9 | เพิ่ม **เทสสัญญาข้าม endpoint** แบบเดียวกับ Breakdown: ขยายเทส `$ref` เดิมให้ครอบ `Character` และ `House` รวมเป็น **3 ชิ้นเท่านั้น** (`Breakdown`, `Character`, `House`) **ห้ามขยายไปตรวจ field อื่น** เจอเพิ่มให้จดเป็นหนี้ |

### 3) รูปทรง response เป้าหมายต่อ endpoint
ที่มาของ "ก่อน": `.scratch/shape-1/INVENTORY.md` ข้อ 1-2 · ลำดับ key ในออบเจ็กต์ไม่ใช่ข้อกำหนด

| endpoint | ฟิลด์ก่อน | ฟิลด์หลัง |
|---|---|---|
| `POST /test/submit` (201) | `resultId`, `guestToken` (nullable), `mbtiType`, `character { name, house, imageUrl, description }`, `goldenPairType`, `breakdown` | `resultId`, `guestToken` (nullable), `mbtiType`, `character { name, imageUrl, tagline, body }`, **`house`** (ระดับบน, `House`), **`goldenPair`**, `breakdown` |
| `GET /results/{resultId}` (200) | `mbtiType`, `character { name, imageUrl, description }`, `house`, `goldenPair`, `compatibleTypes[]`, `challengingTypes[]`, `breakdown` | `mbtiType`, `character { name, imageUrl, tagline, body }`, `house` (`House`), `goldenPair`, `compatibleTypes[]`, `challengingTypes[]`, `breakdown` — **ไม่มี `resultId`** (ข้อ 3) |
| `GET /share/{shareToken}` (200, SharedResultView) | `mbtiType`, `character { name, imageUrl, description }`, `house`, `goldenPair` | `mbtiType`, `character { name, imageUrl, tagline, body }`, `house` (`House`), `goldenPair` |
| `GET /results` (200) item | `id`, `mbtiType`, `character { name, imageUrl }`, `createdAt` | **`resultId`**, `mbtiType`, `character { name, imageUrl }` (`Character.pick`), `createdAt` — ไม่เพิ่ม `house` (ข้อ 8) |
| `POST /results/{resultId}/claim` (200) | เหมือน item ของ list (`id`, …) | เหมือน item ของ list (**`resultId`**, …) — ใช้ `ResultListItem` ตัวเดียวกัน |
| `GET /share/{shareToken}/compare` | `label`, `myType`, `theirType` | ไม่เปลี่ยน |
| `POST /share` | `shareToken` | ไม่เปลี่ยน |
| `GET /api/me` | `id`, `email`, `name`, `image` | ไม่เปลี่ยน (ไม่เกี่ยวกับผล) |

ชิ้นส่วนกลางที่ต้องมีหลังเสร็จ (component ใน OpenAPI): `Breakdown` (มีอยู่แล้ว `src/assessment/schema/breakdown.schema.ts:14-21`), `Character`, `House`

### 4) ข้อเท็จจริงที่รู้ และสิ่งที่ต้องตรวจก่อนลงมือ

**รู้แล้ว [อ่านจากโค้ด]**
- DB เก็บ `house` เป็น **text NOT NULL** (`src/assessment/repositories/schema.ts:24`) ไม่ใช่ enum และไม่มี check constraint; enum 4 บ้านจะมีที่ชั้น Zod/response เท่านั้น (ค่าใน seed: Foxwit, Moonmoth, Wolfward, Swiftwing — `seed-data.ts` `MBTI_TYPES`)
- `description` ถูกเก็บเป็น `"<tagline>\n\n<body>"` ในคอลัมน์เดียว และ `content-lock.test.ts` ล็อกว่าทุกตัวแยกได้ 2 ส่วนพอดี (`src/assessment/repositories/content-lock.test.ts`)
- ตอนนี้ response ส่ง `description` ตามที่เก็บ ไม่แยก (`get-result.services.ts:82-86`, `submit-test.services.ts:65-70`, `shared-result-view.ts:18-22`)
- `Breakdown` เป็นแบบอย่างของ "ชิ้นส่วนกลาง + เทส `$ref`": เทส `both responses reference one shared Breakdown schema of 4 integer % fields` (`src/assessment/controllers/submit-test.controllers.test.ts:455-470`, `$ref` ที่ `:463-466`)
- ไม่มี frontend ใน repo (INVENTORY ข้อ 4) การเปลี่ยน key จึงไม่ทำให้โค้ดผู้บริโภคใน repo พัง นอกจากเทส

**ต้องตรวจก่อนลงมือ (ยังไม่รู้ — อย่าเดา ตรวจด้วย spike เล็กหรืออ่านซอร์ส `@hono/zod-openapi` แล้วรายงาน)**
1. `.pick({ name, imageUrl })` กับ schema ที่ลงทะเบียนด้วย `.openapi("Character")` เข้ากับระบบ component ของ `@hono/zod-openapi` ได้ไหม และ OpenAPI ออกมาเป็น `$ref` เดิม (`#/components/schemas/Character`) หรือสร้าง component ใหม่/inline ให้ list/claim (มีผลต่อเทส `$ref` ข้อ 9: ชิ้นที่ `.pick` ต้องไม่ทำให้เทสสัญญาแตก — ถ้า `.pick` ได้ inline ให้รายงานผู้ใช้ก่อน ห้ามเปลี่ยนการตัดสินใจเอง)
2. `House` เป็น Zod enum ที่ลงทะเบียน component ได้เป็น `$ref` ตอนใช้เป็น property ระดับบนหรือไม่ (property ที่เป็น enum ลงทะเบียน component ต้องใช้ `.openapi("House")` และตรวจผลจริง)
3. `c.json(...)` ตรวจ response กับ Zod ตอนรันหรือไม่ หรือแค่ชนิดตอน compile (INVENTORY ข้อ "ไม่รู้" 3) — มีผลต่อว่า enum `House` จะกันค่าแปลกจาก DB ได้จริงหรือไม่
4. `create-share.services.ts` ยังไม่ได้อ่าน (ไม่น่ากระทบเพราะ `POST /share` ไม่เปลี่ยน แต่ต้องอ่านยืนยัน)
5. พฤติกรรมเมื่อ `house` ใน DB (text) ไม่อยู่ใน enum ทั้ง 4 (ไม่ควรเกิดตาม seed + เทส lock) — ตัดสินตอน implement แบบไม่ขยายขอบเขต; ถ้าไม่ชัดว่าควรโยน error/ปล่อยผ่าน ให้ถามผู้ใช้ ห้ามเดา
6. ตำแหน่งที่ทำ split ของ `description`: การตัดสินใจ 5 กำหนดแค่ "ใน service ที่ชั้น response" แต่ `getResult`, `submitTest` และ Sharing (`toSharedResultView`/`viewShare`) เป็นคนละ module (และ Sharing import Assessment ได้เฉพาะ `src/assessment/public/` ตามกฎ dependency-cruiser) ต้องดูก่อนว่าฟังก์ชันแยกตัวเดียวจะวางที่ไหนโดยไม่ผิดกฎ `lint:deps` (เป็นรายละเอียด implementation ไม่ใช่การเปิดถกการตัดสินใจ)

### 5) ไฟล์/ฟังก์ชันที่เกี่ยวข้อง (path:line จาก INVENTORY.md; พาธสัมพัทธ์ `server/`)

**Zod schema ที่ต้องแก้/สร้าง**
| ไฟล์:บรรทัด | งาน |
|---|---|
| `src/assessment/schema/submit-test.schema.ts:60-77` (`SubmitTestResponse`, `character` `:68-73`, `goldenPairType` `:74`) | ย้าย `house` ขึ้นบน, `goldenPairType` → `goldenPair`, ใช้ `Character`/`House` กลาง |
| `src/assessment/schema/get-result.schema.ts:22-38` (`character` `:25-29`, `house` `:30`) | ใช้ `Character`/`House` กลาง |
| `src/sharing/schema/view-share.schema.ts:11-24` (`character` `:14-18`, `house` `:19`) | ใช้ `Character`/`House` กลาง |
| `src/assessment/schema/list-results.schema.ts:5-15` (`id` `:7`, `character` `:9-12`) | `id` → `resultId`; `Character.pick({ name, imageUrl })` |
| `src/assessment/schema/breakdown.schema.ts:14-21` | แบบอย่างของชิ้นส่วนกลาง (ไม่แก้) |
| (ใหม่) ไฟล์ชิ้นส่วนกลางของ `Character` และ `House` | ตำแหน่งไฟล์ตัดสินตอน implement ให้สอดคล้องกับ `breakdown.schema.ts` และกฎ `lint:deps` (Sharing ต้องไม่ import `src/assessment/` นอกจาก `public/`) |

**ตัวประกอบ object / ชนิด TS**
| ไฟล์:บรรทัด | งาน |
|---|---|
| `src/assessment/services/submit-test.services.ts:9-21,61-73` (`SubmitTestResult`, `submitTest`) | โครงใหม่ + split description |
| `src/assessment/services/get-result.services.ts:15-23,80-98` (`GetResultResponse`, `getResult`) | split description |
| `src/sharing/acl/shared-result-view.ts:4-9,16-27` (`SharedResultView`, `toSharedResultView`) และ `src/assessment/public/index.ts:28-33` (`SharedResultData`) | split description; ACL ยังเลือกฟิลด์ทีละตัว (allowlist) |
| `src/assessment/services/list-results.services.ts:5-19,22-27` (`ResultListItem`, `toResultListItem`) และ `src/assessment/services/claim-result.services.ts:17-32` | `id` → `resultId` (ฟังก์ชันเดียวใช้ร่วม list `:49` และ claim `:30`) |
| Query ที่ join (ไม่ต้องแก้ ถ้า split ทำที่ service): `get-result.repository.ts:6-28`, `submit-test.repository.ts:6-20`, `shared-result.repository.ts:9-28`, `list-results.repository.ts:10-29`, `claim-result.repository.ts:38-51` | อ้างอิงเท่านั้น (ห้ามแตะ DB/seed) |

**เทสที่คาดว่าจะกระทบ**
| เทส | เหตุผล |
|---|---|
| `src/assessment/controllers/list-results.controllers.test.ts` (keys `:155-161`, OpenAPI item schema `:292-298`, และทุกที่ที่อ่าน `.id` ของ item) | key `id` → `resultId` |
| `src/assessment/controllers/claim-result.controllers.test.ts` (keys `:94-95`, และที่ใช้ `.id` ของผล claim) | key `id` → `resultId` |
| `src/assessment/controllers/submit-test.controllers.test.ts` (keys `:86-103`, `goldenPairType` `:97`, character toEqual `:106-120`, `b.character toEqual a.character` `:265-282`, OpenAPI `$ref` `:455-470`) | `house` ขึ้นบน, `goldenPair`, tagline/body, **ขยายเทส `$ref`** |
| `src/assessment/controllers/get-result.controllers.test.ts` (keys `:116-139`, full body `:311-320`, OpenAPI `:427-460`) | tagline/body แทน description, `$ref` |
| `src/share-view.test.ts` (`field for field the same as GET /results/:resultId` `:109-125`, matched character `:148-174`, AC2 `:178`, OpenAPI `:271`) | **ล็อกว่า share view == get-by-id** ต้องยังเท่ากันหลังเปลี่ยน |
| `src/sharing/acl/shared-result-view.test.ts` และ `src/assessment/public/public.test.ts:146-168` | รูปทรง `SharedResultData`/view ถ้าย้ายจุดแยก description |
| `src/assessment/repositories/content-lock.test.ts` | **ต้องยังเขียวโดยไม่แก้**: ล็อก DB/seed (`"tagline\n\nbody"`) ซึ่งไม่เปลี่ยน; ควรมีเทสใหม่ของการแยก tagline/body ที่ชั้น response อ้างค่าจาก seed |
| `src/share-compare.test.ts`, `src/share-create.test.ts`, `src/identity/controllers/me.controllers.test.ts`, `src/compatibility-label.test.ts` | คาดว่าไม่กระทบ (ตรวจยืนยันตอนรัน) |

**เอกสารที่ต้องตรวจ (docs-stale check)**
- `docs/adr/006-sharing-share-link-and-compare.md:30` (นิยาม SharedResultView และฟิลด์), `.claude/CLAUDE.md` (Ubiquitous Language: SharedResultView = mbtiType, character, house, goldenPair), `.scratch/content-1/REPORT-round2.md` (บอก frontend ให้ `split("\n\n")` — จะล้าสมัยเมื่อแยกที่ response), `.scratch/shape-1/INVENTORY.md` (ภาพก่อนแก้)

### 6) ขอบเขตที่ห้ามทำ
- ไม่เปลี่ยน DB / seed / migration / schema ของ Drizzle
- ไม่รีซีด / ลบ / รีเซ็ตฐานข้อมูลใดๆ (กฎ "ห้ามลบหรือรีเซ็ตฐานเอง" มีผล ต้องขออนุญาตเป็นครั้งๆ)
- ไม่เพิ่มฟีเจอร์ ไม่เพิ่ม field นอกรายการข้อ 3 ไม่ย้าย field อื่น (เช่น `compatibleTypes`, `breakdown`, `createdAt`)
- ไม่เปิดถกการตัดสินใจ 9 ข้อใหม่; ถ้าเจอเหตุที่ทำตามไม่ได้ ให้หยุดและรายงานพร้อมหลักฐาน
- อะไรนอกขอบเขต (เช่น ความต่างอื่นที่พบ, field อื่นที่ควรทำเป็นชิ้นส่วนกลาง) ให้จดเป็น "หนี้" ใน HANDOFF นี้ ไม่ทำเอง
- กติกาเดิมของโปรเจกต์: ห้าม `git add`/`git commit` (ผู้ใช้ commit เอง), ใช้ `bun` ไม่ใช้ `npx`, ห้ามพิมพ์ secret/URL/token/connection string, ทุกการแก้ logic ต้องมี mutation proof, ทำเฉพาะที่ถูกขอ

### 7) เกณฑ์เสร็จ
1. **เทสเขียวทั้งหมด:** `cd server && bun run verify` (check → typecheck → lint:deps → test)
2. **Mutation proof** (ทำแล้วคืนค่าทุกข้อ แสดงผลแดงก่อนคืน ตรวจ sha256/`git grep MUTATION`): อย่างน้อยครอบ — (ก) ย้าย `house` กลับเข้า `character` ใน endpoint หนึ่ง → เทสสัญญา/keys แดง, (ข) ชื่อ key `resultId` กลับเป็น `id` ใน list หรือ claim → แดง, (ค) split description ผิด (สลับ tagline/body หรือไม่ split) → แดง, (ง) ให้ endpoint หนึ่งนิยาม `Character` หรือ `House` ซ้ำ (ไม่ใช้ `$ref`) → เทสสัญญา 3 ชิ้นแดง
3. **เทสสัญญาข้าม endpoint 3 ชิ้น** (`Breakdown`, `Character`, `House`) อ้าง `$ref` เดียวกัน; ไม่ขยายไปตรวจ field อื่น (ข้อ 9)
4. **Docs-stale check:** ค้นเอกสาร/ADR/CLAUDE.md/HANDOFF ที่อ้างรูปทรงเก่า (`goldenPairType`, `character.house`, `id` ของ list/claim, `description` ของ response, `split("\n\n")`) รายงานตำแหน่ง; แก้เฉพาะไฟล์ที่ผู้ใช้อนุมัติ
5. รายงานปิดงานบอกผลข้อ "ต้องตรวจก่อนลงมือ" ทั้ง 6 ข้อ และรายการ "หนี้" ที่จดไว้

### หนี้ที่จดไว้ (เริ่มว่าง)
- (ยังไม่มี) — เพิ่มที่นี่เมื่อพบความต่างอื่นระหว่าง implement; ตัวอย่างจาก INVENTORY ที่ **ไม่อยู่ในขอบเขตนี้**: Zod `label` ของ compare เป็น `string` ไม่ใช่ enum ชนิดจริง (`compare-share.schema.ts:29`), `breakdown` มีแค่ submit/get-by-id

### ขั้นต่อไป
ผู้ใช้สั่งเริ่มรอบ implement → ตรวจ 6 ข้อใน "ต้องตรวจก่อนลงมือ" ก่อน → RED (เทส) → GREEN → mutation → docs-stale → `verify`

## Session 2026-12-02 (ต่อ) — แก้ลำดับใน POST /test/submit (แนวทาง A, ผู้ใช้เลือก)
- ปัญหา: `submitTest` ไม่มี transaction และเดิมประกอบ `character`/`house` (`toCharacterProfile`/`parseHouse`/`splitDescription`) **หลัง** `insertTestResult` → ถ้าข้อมูลอ้างอิงผิดรูป ได้ 500 แต่แถว `test_result` ค้างอยู่ (guest: แถวกำพร้า, user: ขึ้นใน GET /results ทั้งที่ client เห็นว่าล้ม)
- แก้: ประกอบ `character` และ `house` **ก่อน** insert (`server/src/assessment/services/submit-test.services.ts`) ไม่เปลี่ยนรูปทรง response ไม่เพิ่ม transaction
- เทสใหม่: `server/src/assessment/services/submit-test.services.test.ts` (fake Db ไม่ต่อฐาน): ข้อมูลผิดรูป 4 แบบ + owner แบบ userId → throw และไม่มี insert; positive control; ไม่มีตัวละคร → throw ก่อน insert
- RED: แดง 5 (แถวถูก insert ก่อน throw) · GREEN: 7/7 · mutation (คืนลำดับเดิม): แดง 5 แล้วคืน sha256 ตรง · `bun run verify` เขียว
- ยังไม่ได้กันกรณี throw หลัง insert ด้วยเหตุอื่น (ตอนนี้ไม่มีโค้ดอื่นที่ throw หลัง insert); แนวทาง B (transaction) จดเป็นหนี้ ไม่ทำ
