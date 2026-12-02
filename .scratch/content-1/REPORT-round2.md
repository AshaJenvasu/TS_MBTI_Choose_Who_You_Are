# REPORT — CONTENT-1 รอบ 2 (implement)

วันที่: 2026-12-02 · สถานะ: **เสร็จ พร้อมให้ผู้ใช้ commit** (ผมไม่ได้รัน `git add` / `git commit`)
`cd server && bun run verify` เขียว: check, typecheck, lint:deps (118 modules / 384 dependencies), test 29 ไฟล์ 498 เทส

## 1) ไฟล์ที่แก้
| ไฟล์ | แก้อะไร |
|---|---|
| `server/src/assessment/repositories/seed-data.ts` | house 4 บ้าน; ชื่อตัวละคร = type; description 16 ตัว (`PROFILES` แบบ `Record` ครบ 16 code ถ้าขาดตัวหนึ่ง compile ไม่ผ่าน); กฎความเข้ากันใหม่ (silver 16 + challenging 64 = 80 แถว); golden pair คงเดิม; `imageUrl` คงเดิม; คอมเมนต์ "placeholder/TODO" ที่ไม่จริงแล้วถูกแทนด้วยคำอธิบายกฎจริง |
| `server/src/assessment/repositories/seed-reference-data.ts` | แก้แค่คอมเมนต์ 96 → 80 แถว |
| `server/src/assessment/services/compatibility-cache.ts` | `COMPAT_CACHE_KEY_VERSION` v1 → v2 (บรรทัด 8) |
| `server/src/assessment/repositories/content-lock.test.ts` (ใหม่) | ล็อกครบ 16 type: house, ชื่อ = type, description ตรงข้อมูลตายตัว, imageUrl คงเดิม, 4 บ้าน × 4 type; ตารางข้อความอยู่ในไฟล์นี้ (สำเนาอิสระ ไม่ derive จาก seed) ตรวจทั้งกับ `seed-data.ts` (pure) และกับฐาน test |
| `server/src/assessment/repositories/reference-data.test.ts` | 96→80 แถว (16 compatible + 64 challenging); ตัวอย่างคู่ INFJ↔INFP → INFJ↔ENTP; แต่ละ type มี compatible 1 + challenging 4; เทสกฎคู่เงิน/ท้าทายจากข้อมูลในฐาน; H1 constraints ใช้ INFJ→ENTP |
| `server/src/compatibility-label.test.ts` | AC4 = 16/16/16/64/144; เพิ่มเทส COMPATIBLE = คู่เงินเป๊ะ (1 ต่อ type), CHALLENGING 4 ต่อ type, ตาราง seed 80 แถวและมีทิศกลับครบ |
| `server/src/assessment/public/public.test.ts` | เทส S2 อ้างค่าจาก `seed-data` (ไม่ฮาร์ดโค้ดข้อความ); S3 pair facts: ENFP↔INTJ compatible, ENFP↔INFP ไม่มีแถวแล้ว |
| `server/src/share-view.test.ts` | ชื่อตัวละคร ISTJ อ้างจาก `CHARACTERS` |
| `server/src/share-compare.test.ts` | AC1: COMPATIBLE = ENFP↔INTJ; เพิ่ม NEUTRAL = ENFP↔INFP (เดิมเป็น COMPATIBLE) |
| `server/src/assessment/controllers/get-result-cache.controllers.test.ts` | key v1 → v2 (2 จุด), จำนวนแถว 96 → 80 |
| `.scratch/content-1/HANDOFF.md`, `REPORT-round2.md` | เอกสาร session นี้ |

ไม่ได้แตะ: schema, migration, รูป, `global-setup.ts`, `seedReferenceData` (ยังเป็น `onConflictDoNothing`), ฐาน dev

## 2) ขั้น 0 (อ่านอย่างเดียว) — ตัวเลข
คำนวณด้วยสคริปต์ชั่วคราวกับ seed เดิม (ลบสคริปต์แล้ว):
- SAME 16 · GOLDEN 16 · SILVER 16 · CHALLENGING 64 · NEUTRAL 144 → **16/16/16/64/144 ตรง**
- สมมาตรทุกคู่: **จริง**
- golden ตามกฎ = `goldenPairType` เดิม 16/16: **ตรง**
- challenging ตามกฎ = แถว challenging เดิม 64/64 (ชุดเดียวกัน) และ 4 ต่อ type: **ตรง**
- silver 1 ต่อ type, คง N/S, ซ้ำกับ compatible เดิม 0 จาก 32 (ทั้ง 16 คู่เป็นของใหม่, compatible เดิม 32 แถวหายไป)
- ตารางใน DB: silver 16 + challenging 64 = **80 แถว**

## 3) หลักฐาน RED → GREEN
- RED (seed ยังเดิม): 36 เทสแดง เหตุผลที่ถูก: กฎเก่าให้ COMPATIBLE 32/แถว 96, key เป็น v1, ข้อมูลเป็น placeholder
- GREEN รอบแรก (แก้ seed + v2 แต่ฐาน `mbti_test` ยังเก่า): เทส pure เขียว 472, แดง 26 ตัว ทั้งหมดเพราะฐานเก่า (ฐานมี 112 แถว = 96 เก่า + 16 silver ที่ `onConflictDoNothing` เพิ่ม; ชื่อ/บ้านยัง placeholder)
- หลังผู้ใช้อนุญาต drop `mbti_test` ครั้งเดียว: drop เฉพาะ `mbti_test` (container เดียว, ไม่ต้อง FORCE, ฐาน `mbti`/`postgres` ยังอยู่ครบ ตรวจแล้วก่อน/หลัง) → global-setup สร้าง/migrate/seed ใหม่เอง
  - ตารางความเข้ากันในฐานใหม่: **80 แถว (16 compatible + 64 challenging)**
  - ผลเทส: **29 ไฟล์ 498 เทส เขียวทั้งหมด** (26 ตัวที่เคยแดงเขียวครบ)
- `bun run verify` เขียว (ดูหัวไฟล์)

## 4) Mutation proof (คืนค่าทุกข้อ ตรวจ sha256 ตรงไฟล์เดิม และ `git grep --untracked MUTATION` ใน `server/src` ไม่เจอ)
- **a1** เติม 1 ตัวอักษร (`ๆ`) ท้าย body ของ INTJ ใน `seed-data.ts` → แดง: "every character is named exactly like its type, with the agreed description…" (pure) และ DB lock test* → คืนแล้วเขียน
- **a2** สลับ house ของ ISTJ จาก Wolfward เป็น Foxwit → แดง 3: "every type has the agreed house", "4 houses of 4 types…", DB lock test* → คืนแล้ว
- **b** ทำให้แถว INFJ→ESTP หายทิศเดียว (ทิศกลับ ESTP→INFJ ยังอยู่) → แดง: "label(A,B) equals label(B,A) for all 256 type pairs", "256 pairs → 16/16/16/64/144", "CHALLENGING pairs are exactly…", "the seed table has 80 rows… each row has its reverse" (+ DB lock test*) → คืนแล้ว
- **c** ย้อน `COMPAT_CACHE_KEY_VERSION` เป็น `v1` (หลังฐาน test ใหม่แล้ว) → `get-result-cache.controllers.test.ts` แดง 6 จาก 18 (ข้อความ: คาด `type-compat:v2:ENFP` ได้ `v1`) → คืนแล้ว 18/18 เขียว
- *หมายเหตุ: ตอนทำ a/b ฐานทดสอบยังเก่า ดังนั้นแถว "DB lock test" แดงอยู่แล้วก่อน mutation จึงไม่นับเป็นหลักฐาน หลักฐานของ a/b มาจากเทส pure ที่ปกติเขียวและแดงเพราะ mutation จริง
- เทส "ฐาน test เทียบ seed" ยังไม่มี: ถ้าแก้ seed แล้วลืม reseed ฐาน เทส DB lock และเทสจำนวน 80 แถวจะแดงเอง (เป็นด่านกันพลาดที่ได้มาฟรีรอบนี้ แต่ใช้ได้เฉพาะตัวเลขที่ล็อก)

## 5) สิ่งที่ตัดสินใจเองระหว่างทาง
1. **description เก็บเป็นคอลัมน์เดียว:** schema มีแค่ `description` (ไม่มี tagline) จึงเก็บ `"<tagline>\n\n<body>"` (`\n\n` = หนึ่งบรรทัดว่าง) frontend ต้องแยกด้วย `split("\n\n")` เทสล็อกว่าทุกตัวแยกได้ 2 ส่วนพอดี ไม่มีช่องว่างเกิน
2. **กฎ silver/challenging ในโค้ด:** เขียนด้วย "ตัวอักษรต่างกัน" (ตัวอักษรเป็นคู่ จึง = สลับ) ไม่ใช้ตาราง flip; golden ยังเป็นค่าตายตัวในแถว `MBTI_TYPES`
3. **ลบ TODO/คอมเมนต์ placeholder ใน `seed-data.ts`** เพราะไม่จริงแล้ว (ตัดสินใจกฎแล้ว) แทนด้วยคอมเมนต์อธิบายกฎและเตือนให้ bump cache version
4. **ตารางข้อความใน `content-lock.test.ts` ซ้ำกับ seed โดยตั้งใจ** (สำเนาอิสระ ไม่งั้น mutation a ไม่มีทางแดง) ส่วนเทสอื่นอ้างค่าจาก `seed-data` ตามที่สั่ง
5. **ไม่แก้ `shared-result-view.test.ts`:** fixture ภายในไฟล์ยังใช้ข้อความเก่า `Type ENFP Placeholder` เป็น input สังเคราะห์ของ ACL (ไม่อ่าน seed) เทสเขียว แต่ข้อความล้าสมัย ถ้าต้องการให้แก้เพิ่มบอกได้
6. เพิ่มคู่ ENFP↔INFP เป็นเทส NEUTRAL (เดิม COMPATIBLE) ใน share-compare และ public.test เพื่อบันทึกว่ากฎเปลี่ยน

## 6) ขั้น 4 — วิธีรีซีดฐาน dev (ผมไม่ได้แตะฐาน dev และไม่ได้อ่านข้อมูลในนั้น)

**ข้อควรระวังก่อน:** ห้ามรัน `bun run db:seed` บนฐาน dev เก่าเฉยๆ
- ฐานเก่ามี compatible 32 แถวของกฎเดิม `db:seed` จะ **เพิ่ม** คู่เงิน 16 แถวเข้าไป ได้ 112 แถว (เหมือนที่เกิดกับ `mbti_test`) = ข้อมูลผิดโดยไม่มี error
- ชื่อ/บ้าน/คำอธิบาย/แถวเดิมไม่เปลี่ยน (`onConflictDoNothing`) และลบแถวไม่ได้เพราะ FK จาก `test_result` (และ `share_link` → `test_result`)
- แคช: key v2 ทำให้ค่า v1 เข้าไม่ถึงเอง (หมดอายุภายใน 24 ชม.) ไม่ต้องล้าง

**ทางเลือก (เรียงจากที่แนะนำ)** — ให้ผู้ใช้รันเอง หยุด dev server ก่อนทุกทาง
- **A. drop + สร้างฐาน dev ใหม่ใน container เดิม (แนะนำ)**
  1. หยุด `bun run dev`
  2. ต่อเข้า container ฐานกลางด้วยตัวแปรในตัว container (ไม่ต้องรู้ user/password): `docker exec mbti_app_postgres sh -c 'psql -U "$POSTGRES_USER" -d postgres -c "DROP DATABASE mbti WITH (FORCE)" -c "CREATE DATABASE mbti"'`
  3. `cd server && bun run db:setup` (migrate + seed)
  4. ดู 80 แถว: `docker exec mbti_app_postgres sh -c 'psql -U "$POSTGRES_USER" -d mbti -At -c "select count(*) from mbti_type_compatibility"'`
  - ข้อดี: ผลสะอาดตรง seed 100%, ไม่แตะ volume/ฐาน test/container, ง่าย
  - ข้อเสีย: **ข้อมูล dev ทั้งฐานหาย** (ผู้ใช้ Better Auth, ผลทดสอบ, share link) ต้อง sign-in ใหม่; ต้องแน่ใจว่าชื่อฐาน dev คือ `mbti` (เช็คจาก `\l` ก่อนรัน; ผมเห็นรายชื่อฐานใน container มี `mbti`, `postgres` เท่านั้นหลัง drop test) และถ้า owner/ค่าตั้งของฐานเดิมต่างจากค่าเริ่มต้นต้องปรับ [วิเคราะห์ ยังไม่ทดสอบ]
- **B. ล้าง volume ทั้ง container**
  - `cd server && bun run db:down` (ไม่ลบ volume) → หา volume ด้วย `docker volume ls` (มี `mbti_pgdata` พร้อม prefix ของ compose) → `docker volume rm <ชื่อ>` → `bun run db:up` → `bun run db:setup`
  - ข้อดี: เริ่มใหม่จริงทั้งระบบ · ข้อเสีย: ลบข้อมูล **ทุกฐาน** ใน volume รวม `mbti_test` (เทสสร้างใหม่เอง), ขั้นตอนเยอะ, ลบ volume ผิดตัวกู้คืนไม่ได้
- **C. เก็บข้อมูลเดิม แก้ในที่ (ถ้าต้องรักษาผู้ใช้/ผล/ลิงก์)**
  1. ใน transaction เดียว: `UPDATE mbti_type_info SET house = …` (16 แถว), `UPDATE "character" SET name = …, description = … WHERE mbti_type = …` (16 แถว), `DELETE FROM mbti_type_compatibility` (ล้างทั้งตาราง)
  2. `bun run db:seed` (ตารางความเข้ากันว่าง จึงใส่ 80 แถวใหม่ครบ; แถวอื่นถูกข้าม)
  3. ตรวจ: 80 แถว (16 + 64), และเทียบ 16 แถวกับ `seed-data.ts`
  - ข้อดี: `test_result`/`share_link`/ผู้ใช้ไม่หาย (id ของ character ไม่เปลี่ยน FK ไม่ชน) · ข้อเสีย: ต้องเขียน UPDATE 32 ค่า (ข้อความไทยยาว) ด้วยมือ เสี่ยงพิมพ์ผิด/ตกหล่น; ผมจะไม่ทำเอง เพราะ SQL ที่สร้างจาก seed คือโค้ดใหม่นอกขอบเขต — ถ้าต้องการให้ผมสร้างสคริปต์สร้าง SQL จาก `seed-data.ts` (ให้ผู้ใช้อ่านแล้วรันเอง) บอกได้

**ถ้าจะเปลี่ยน `seedReferenceData` เป็น upsert (`onConflictDoUpdate`) — แจ้งตรงๆ ว่าเป็นการเปลี่ยน behavior ผมไม่ทำเอง ต้องถามก่อน:**
- เปลี่ยนพฤติกรรม `db:seed` และ test global-setup (ทุกรอบเทสจะเขียนทับเนื้อหาอ้างอิง) และทับการแก้มือ
- **ไม่พอสำหรับงานนี้อยู่ดี:** upsert แก้แถวที่ key ตรงกันได้ แต่ลบ compatible เดิม 32 แถวที่กฎใหม่ไม่มีไม่ได้ ต้องมีขั้น "ลบแถวที่ไม่อยู่ใน seed" เพิ่มด้วย (เช่น delete-then-insert ในทรานแซกชัน) ซึ่งเป็นการเปลี่ยนที่ใหญ่กว่า
- ถ้าทำ ต้องแก้ docs ที่บันทึก "ฐาน test ไม่อัปเดตแถวเดิม" (ADR-006 บรรทัด 91, HANDOFF sharing 130-135)

## 7) ความเสี่ยง / สิ่งที่ไม่แน่ใจ
1. **ฐาน dev ยังเป็นข้อมูลเก่า** จนกว่าผู้ใช้จะรีซีด (ข้อ 6) และตอนนั้น endpoint ใน dev จะยังตอบ placeholder
2. **ผลเปลี่ยนต่อข้อมูลที่แชร์ไปแล้ว:** ป้ายความเข้ากันคำนวณตอนเรียก จึงเปลี่ยนทันทีสำหรับลิงก์/ผลเดิม (คู่ compatible เดิม 32 คู่ → NEUTRAL; คู่เงินใหม่ → COMPATIBLE) และ `compatibleTypes` ของ `GET /results/:id` เหลือ 1 ตัวต่อ type (เดิม 2) — เป็นผลของการตัดสินใจ ผมรายงานไว้ ไม่ได้ตัดสินแทน
3. **ใครมีฐาน `*_test` อื่น** ที่ seed ไว้แล้วจะเจอ 112 แถว/ข้อมูลเก่าและเทสแดง (ถ้า CI สร้างฐานใหม่ทุกครั้งไม่เป็นไร) — ความเสี่ยง `onConflictDoNothing` เดิมที่บันทึกไว้แล้ว
4. **เอกสารที่ล้าสมัย (ผมไม่ได้แก้ เพราะนอกขอบเขต):**
   - `.claude/CLAUDE.md:57` ระบุ key `type-compat:v1:<TYPE>` (ตอนนี้ v2)
   - `docs/adr/006-sharing-share-link-and-compare.md:68` ระบุ `COMPATIBLE` 32 / `NEUTRAL` 128 (ตอนนี้ 16 / 144)
   - `.scratch/content-1/INVENTORY.md` (สถานะ placeholder) ล้าสมัยหลัง commit นี้
   - `.scratch/sharing/HANDOFF.md:170` บอกว่าเป็นกฎ placeholder รอ content design
   - `src/sharing/acl/shared-result-view.test.ts` fixture ข้อความเก่า (ข้อ 5.5)
5. ฟิลด์ description ตอนนี้มี `\n\n` — endpoint ส่งตามที่เก็บ (ไม่แยกฟิลด์) ฝั่ง frontend ต้องรู้ว่า tagline = ส่วนแรก; ถ้าอยากได้ฟิลด์แยก ต้องเพิ่มคอลัมน์ (นอกขอบเขต ต้องถามก่อน)
6. รูปยังเป็น `/placeholder/<type>.png` และไม่มีไฟล์จริง (ไม่ได้แตะตามสั่ง)
7. ผมใช้สิทธิ์ drop `mbti_test` ครั้งเดียวตามที่อนุญาต (เฉพาะฐานนั้น, ไม่มี docker rm/stop/down, ไม่ลบ volume, ไม่พิมพ์ credential) หลังจากนี้กฎ "ห้ามลบ/รีเซ็ตฐานเอง" กลับมามีผล

## 8) สถานะ commit
พร้อมให้ผู้ใช้ commit ไฟล์ที่เปลี่ยน (9 ไฟล์โค้ด/เทส + โฟลเดอร์ `.scratch/content-1/`) ผมไม่ได้รัน `git add` หรือ `git commit`
