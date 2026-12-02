# INVENTORY — CONTENT-1 รอบที่ 1: เนื้อหาข้อมูลอ้างอิง 16 type (รายงานอย่างเดียว)

วันที่: 2026-12-02 · ขอบเขต: อ่านอย่างเดียว ไม่แก้โค้ด/เทส/config/seed ไม่รันเทส ไม่ต่อ DB ไม่เปิด `.env`

ป้ายหลักฐานที่ใช้ทั้งไฟล์:
- **[อ่านจากโค้ด]** = อ่านจากไฟล์ที่ระบุแล้วเห็นตรงๆ
- **[วิเคราะห์ ยังไม่ทดสอบ]** = สรุปจากการอ่าน ไม่ได้รันพิสูจน์
- **[ไม่รู้]** = ไม่มีหลักฐานใน repo

พาธทั้งหมดสัมพัทธ์กับ root ของ repo เว้นแต่ขึ้นต้นด้วย `src/` (หมายถึง `server/src/`)

---

## 1) สรุป 5 บรรทัด

1. **placeholder ทั้งหมด:** บ้าน (house), ชื่อตัวละคร, คำอธิบายตัวละคร ครบ 16 type เป็นข้อความอัตโนมัติจากเทมเพลตเดียว (`House X Placeholder`, `Type X Placeholder`, `Type X Placeholder description`) [อ่านจากโค้ด `src/assessment/repositories/seed-data.ts:10-25,30,32`]
2. **รูป = placeholder + ไฟล์ไม่มีจริง:** `imageUrl` เป็น path ในเครื่องรูปแบบ `/placeholder/<type>.png` (16 ค่า ต่างกันต่อ type) แต่ไม่มีไฟล์รูปใดๆ ใน repo และ server ไม่มี static serving [อ่านจากโค้ด `seed-data.ts:31`; ค้นไฟล์รูปทั้ง repo (ไม่นับ node_modules) ไม่พบ]
3. **ว่าง: ไม่มี:** ทุกคอลัมน์ NOT NULL และทุกแถวมีค่า (แต่เป็นค่า placeholder) [อ่านจากโค้ด `src/assessment/repositories/schema.ts:23-24,43-45`]
4. **จริงมีแค่โครงสร้าง:** `typeCode` 16 ตัว และจำนวน/ความสัมพันธ์ของตาราง; `goldenPairType` และตารางความเข้ากัน 96 แถวเป็น "กฎ placeholder" ที่ติด TODO ในโค้ด (`seed-data.ts:4,41`) ไม่ใช่เนื้อหาออกแบบ
5. **ข้อควรระวังตอนใส่เนื้อหาจริง:** `onConflictDoNothing` ทำให้ฐานเก่าไม่อัปเดตเอง (ดูข้อ 6) และมีเทส 3 จุดที่ล็อกข้อความ placeholder ตรงตัว (ดูข้อ 7)

---

## 2) ตารางข้อ 1: 16 แถว (type | บ้าน | ตัวละคร | คำอธิบาย | รูป)

สถานะต่อช่อง: **P** = placeholder (ไม่มีช่อง "จริง" หรือ "ว่าง" ในตารางนี้เลย)
ที่มา: `seed-data.ts:10-25` (บ้าน), `:30` (ชื่อ), `:31` (รูป), `:32` (คำอธิบาย) [อ่านจากโค้ด]

| type | บ้าน | ตัวละคร | คำอธิบาย | รูป (รูปแบบ) | ไฟล์รูปมีจริงใน repo |
|---|---|---|---|---|---|
| INFJ | P · `House INFJ Placeholder` | P · `Type INFJ Placeholder` | P · `Type INFJ Placeholder description` | P · path ในเครื่อง `/placeholder/infj.png` | ไม่มี |
| INFP | P · `House INFP Placeholder` | P · `Type INFP Placeholder` | P · `Type INFP Placeholder description` | P · path ในเครื่อง `/placeholder/infp.png` | ไม่มี |
| INTJ | P · `House INTJ Placeholder` | P · `Type INTJ Placeholder` | P · `Type INTJ Placeholder description` | P · path ในเครื่อง `/placeholder/intj.png` | ไม่มี |
| INTP | P · `House INTP Placeholder` | P · `Type INTP Placeholder` | P · `Type INTP Placeholder description` | P · path ในเครื่อง `/placeholder/intp.png` | ไม่มี |
| ISFJ | P · `House ISFJ Placeholder` | P · `Type ISFJ Placeholder` | P · `Type ISFJ Placeholder description` | P · path ในเครื่อง `/placeholder/isfj.png` | ไม่มี |
| ISFP | P · `House ISFP Placeholder` | P · `Type ISFP Placeholder` | P · `Type ISFP Placeholder description` | P · path ในเครื่อง `/placeholder/isfp.png` | ไม่มี |
| ISTJ | P · `House ISTJ Placeholder` | P · `Type ISTJ Placeholder` | P · `Type ISTJ Placeholder description` | P · path ในเครื่อง `/placeholder/istj.png` | ไม่มี |
| ISTP | P · `House ISTP Placeholder` | P · `Type ISTP Placeholder` | P · `Type ISTP Placeholder description` | P · path ในเครื่อง `/placeholder/istp.png` | ไม่มี |
| ENFJ | P · `House ENFJ Placeholder` | P · `Type ENFJ Placeholder` | P · `Type ENFJ Placeholder description` | P · path ในเครื่อง `/placeholder/enfj.png` | ไม่มี |
| ENFP | P · `House ENFP Placeholder` | P · `Type ENFP Placeholder` | P · `Type ENFP Placeholder description` | P · path ในเครื่อง `/placeholder/enfp.png` | ไม่มี |
| ENTJ | P · `House ENTJ Placeholder` | P · `Type ENTJ Placeholder` | P · `Type ENTJ Placeholder description` | P · path ในเครื่อง `/placeholder/entj.png` | ไม่มี |
| ENTP | P · `House ENTP Placeholder` | P · `Type ENTP Placeholder` | P · `Type ENTP Placeholder description` | P · path ในเครื่อง `/placeholder/entp.png` | ไม่มี |
| ESFJ | P · `House ESFJ Placeholder` | P · `Type ESFJ Placeholder` | P · `Type ESFJ Placeholder description` | P · path ในเครื่อง `/placeholder/esfj.png` | ไม่มี |
| ESFP | P · `House ESFP Placeholder` | P · `Type ESFP Placeholder` | P · `Type ESFP Placeholder description` | P · path ในเครื่อง `/placeholder/esfp.png` | ไม่มี |
| ESTJ | P · `House ESTJ Placeholder` | P · `Type ESTJ Placeholder` | P · `Type ESTJ Placeholder description` | P · path ในเครื่อง `/placeholder/estj.png` | ไม่มี |
| ESTP | P · `House ESTP Placeholder` | P · `Type ESTP Placeholder` | P · `Type ESTP Placeholder description` | P · path ในเครื่อง `/placeholder/estp.png` | ไม่มี |

เหตุผลที่ตัดสินเป็น placeholder (เกณฑ์ของงาน):
- มี TODO/placeholder ใกล้เคียง: `seed-data.ts:1-2` ("Placeholder reference data… Real names/descriptions/compatibility content arrive in the content stage"), `:4`, `:8` ("placeholder names"), `:41` [อ่านจากโค้ด]
- ข้อความเป็นเทมเพลตเดียวทุก type ต่างกันแค่รหัส type และมีคำว่า "Placeholder" ในตัวข้อความเอง [อ่านจากโค้ด `:30,32`]
- ชื่อเป็นแพตเทิร์นอัตโนมัติ (`Type INFJ Placeholder`) [อ่านจากโค้ด]
- รูป: ไม่ได้ชี้ที่เดียวกันหมด (16 path ต่างกัน) แต่เป็นไฟล์ที่ไม่มีอยู่จริง [อ่านจากโค้ด `:31`; ค้นไฟล์ `*.png/*.jpg/*.jpeg/*.webp/*.svg/*.gif` ทั้ง repo ไม่นับ `node_modules` ไม่พบ ไม่พบโฟลเดอร์ชื่อ `placeholder`]
- ไม่มี static serving: ค้น `serveStatic`, `/placeholder`, `static` ใน `src/app.ts`, `src/dev.ts`, `src/index.ts` ไม่พบ [อ่านจากโค้ด] → แม้มีไฟล์ ตอนนี้ server นี้ก็ไม่ได้เสิร์ฟ path นั้น (frontend/CDN อยู่นอก repo นี้ → [ไม่รู้])

ความยาว (นับตัวอักษร ทุก type เท่ากัน เพราะรหัส type ยาว 4 ตัวเสมอ) [วิเคราะห์ ยังไม่ทดสอบ]: บ้าน 22 · ชื่อตัวละคร 21 · คำอธิบาย 33 · imageUrl 21

หมายเหตุ "สิ่งที่จริง" ของ `mbti_type_info`:
- `typeCode` 16 ตัวครบ และ `goldenPairType` ทุกแถวชี้ type อื่นที่มีอยู่ [อ่านจากโค้ด `seed-data.ts:10-25`; เทส `reference-data.test.ts:29-41`]
- แต่กฎ golden pair ที่ใช้ ("สลับตัวอักษรแรกและตัวท้าย", `seed-data.ts:5-8`) อยู่ใต้ TODO `:4` ว่าเป็น placeholder logic → ถือเป็น "โครงที่ใช้ได้ แต่ยังไม่ใช่เนื้อหาที่ออกแบบ"

---

## 3) ตารางข้อ 4: endpoint ไหนส่งฟิลด์ไหนของบ้าน/ตัวละคร/type ออกไป

[อ่านจากโค้ด] ตามชื่อไฟล์ schema (zod-openapi) + service ที่ประกอบ response

| endpoint | ฟิลด์ที่ส่ง (เฉพาะส่วนบ้าน/ตัวละคร/type) | อ้างอิง |
|---|---|---|
| `GET /results/:resultId` (เจ้าของเท่านั้น) | `mbtiType`, `character { name, imageUrl, description }`, `house`, `goldenPair`, `compatibleTypes[]`, `challengingTypes[]` (ยังมี `breakdown`) | `src/assessment/schema/get-result.schema.ts:22-38`; ประกอบที่ `src/assessment/services/get-result.services.ts:80-98`; query `src/assessment/repositories/get-result.repository.ts:6-28` |
| `POST /test/submit` | `mbtiType`, `character { name, house, imageUrl, description }`, `goldenPairType` (ยังมี `resultId`, `guestToken`, `breakdown`) | `src/assessment/schema/submit-test.schema.ts:60-77`; ประกอบที่ `src/assessment/services/submit-test.services.ts:61-73`; query `src/assessment/repositories/submit-test.repository.ts:6-20` |
| `GET /share/:shareToken` (public, SharedResultView) | `mbtiType`, `character { name, imageUrl, description }`, `house`, `goldenPair` (ไม่มี `compatibleTypes`/`challengingTypes`) | `src/sharing/schema/view-share.schema.ts:11-24`; allowlist ที่ `src/sharing/acl/shared-result-view.ts:16-27`; query `src/assessment/repositories/shared-result.repository.ts:9-28` |
| `GET /results` (ประวัติ) | ต่อ item: `id`, `mbtiType`, `character { name, imageUrl }`, `createdAt` (ไม่มี `house`, `description`, `goldenPair`) | `src/assessment/schema/list-results.schema.ts:5-15` |
| `POST /results/{resultId}/claim` (ผลหลัง claim) | เหมือน item ของ `GET /results` (ใช้ `ResultListItem` ตัวเดียวกัน) | `src/assessment/controllers/claim-result.controllers.ts:16,26,36`; `src/assessment/services/claim-result.services.ts:22,30` |
| `GET /share/:shareToken/compare` | `label`, `myType`, `theirType` (ไม่มีฟิลด์บ้าน/ตัวละคร) | `src/sharing/schema/compare-share.schema.ts:29-33` |
| `POST /share` | `shareToken` (ไม่มีฟิลด์บ้าน/ตัวละคร) | `src/sharing/schema/create-share.schema.ts:32` |

ข้อสังเกต (ไม่ใช่การออกแบบ):
- รูปทรงไม่เหมือนกันระหว่าง endpoint: `POST /test/submit` ใส่ `house` ไว้ใน `character` และเรียก golden pair ว่า `goldenPairType` ส่วน `GET /results/:id` และ share ใส่ `house` ไว้ระดับบน และเรียก `goldenPair` [อ่านจากโค้ด]
- ตัวละครใน `GET /results` และ share join ด้วย `character.id = test_result.matched_character_id`; ใน submit join ด้วย `character.mbti_type = mbti_type_info.type_code` [อ่านจากโค้ด `get-result.repository.ts:24`, `shared-result.repository.ts:24`, `submit-test.repository.ts:17`]
- ไม่มี endpoint ที่ดึงรายการ 16 type/16 ตัวละครทั้งชุด (เช่น หน้ารวมบ้าน) [อ่านจากโค้ด: ค้นใน schema ของ assessment/sharing ข้างต้นไม่พบ route ลักษณะนี้] → [ไม่รู้ว่าวางแผนไว้ไหม]

---

## 4) ข้อ 2: ภาษา/น้ำเสียง และความยาวคำอธิบาย

- ภาษา: **อังกฤษล้วน** (มีเพียงรหัส type สี่ตัวอักษรแทรก) ไม่มีไทย ไม่มีข้อความผสม [อ่านจากโค้ด `seed-data.ts:10-25,30,32`]
- น้ำเสียง: ไม่มี (เป็นป้ายบอกว่า placeholder) [อ่านจากโค้ด]
- ความยาวคำอธิบาย: **33 ตัวอักษร / 4 คำ ทุก type เท่ากัน** → เฉลี่ย 33 [วิเคราะห์ ยังไม่ทดสอบ: นับจากเทมเพลต `Type ${typeCode} Placeholder description`]
- คำอธิบายซ้ำเทมเพลตเดียวทั้ง 16 type [อ่านจากโค้ด `:32`]
- ที่มาของทิศทางภาษาในอนาคต: `DESIGN.md:50-51` กำหนดฟอนต์ Cinzel สำหรับ "ชื่อบ้าน/โลโก้" (อังกฤษสั้นๆ) และ IBM Plex Sans Thai สำหรับเนื้อหา (ไทย+อังกฤษ) [อ่านจากโค้ด] — เป็นข้อมูลแวดล้อม ไม่ได้ระบุว่าบ้าน/ตัวละครต้องภาษาไหน → [ไม่รู้]

---

## 5) ข้อ 3: ชื่อบ้านและชื่อตัวละคร 16 ตัว (ชื่อเท่านั้น) ให้ผู้ใช้ตรวจเอง

[อ่านจากโค้ด `seed-data.ts:10-25` และ `:30`]

| # | type | ชื่อบ้าน | ชื่อตัวละคร |
|---|---|---|---|
| 1 | INFJ | House INFJ Placeholder | Type INFJ Placeholder |
| 2 | INFP | House INFP Placeholder | Type INFP Placeholder |
| 3 | INTJ | House INTJ Placeholder | Type INTJ Placeholder |
| 4 | INTP | House INTP Placeholder | Type INTP Placeholder |
| 5 | ISFJ | House ISFJ Placeholder | Type ISFJ Placeholder |
| 6 | ISFP | House ISFP Placeholder | Type ISFP Placeholder |
| 7 | ISTJ | House ISTJ Placeholder | Type ISTJ Placeholder |
| 8 | ISTP | House ISTP Placeholder | Type ISTP Placeholder |
| 9 | ENFJ | House ENFJ Placeholder | Type ENFJ Placeholder |
| 10 | ENFP | House ENFP Placeholder | Type ENFP Placeholder |
| 11 | ENTJ | House ENTJ Placeholder | Type ENTJ Placeholder |
| 12 | ENTP | House ENTP Placeholder | Type ENTP Placeholder |
| 13 | ESFJ | House ESFJ Placeholder | Type ESFJ Placeholder |
| 14 | ESFP | House ESFP Placeholder | Type ESFP Placeholder |
| 15 | ESTJ | House ESTJ Placeholder | Type ESTJ Placeholder |
| 16 | ESTP | House ESTP Placeholder | Type ESTP Placeholder |

ข้อสังเกตสำหรับการตรวจลิขสิทธิ์:
- ทั้ง 32 ชื่อเป็นแพตเทิร์นอัตโนมัติ ไม่มีชื่อที่ออกแบบแล้ว จึงไม่มีชื่อใดอ้างถึงตัวละคร/บ้านที่มีลิขสิทธิ์ แต่ก็ยังไม่ใช่ original design — ยังไม่มีอะไรให้ตรวจ [วิเคราะห์ ยังไม่ทดสอบ]
- ทิศทางธีมที่เกี่ยวกับลิขสิทธิ์ (บริบทเท่านั้น): `DESIGN.md:5` ธีม "Magic Academy (อารมณ์ Harry Potter) ผสม anime"; `DESIGN.md:86` อ้างอิงภาพ "อธิบายเป็นคำ ไม่แนบรูปจริง เพื่อหลีกเลี่ยงลิขสิทธิ์" [อ่านจากโค้ด] — ผู้ใช้ควรตระหนักว่าธีมอ้างอิงงานมีลิขสิทธิ์ ชื่อบ้าน/ตัวละครจริงจึงต้องตรวจเป็นพิเศษ (ข้อความนี้เป็นข้อสังเกต ไม่ใช่การตัดสินใจเนื้อหา)

---

## 6) ข้อ 5: คอลัมน์ใน schema และสิ่งที่ schema ยังไม่มี

[อ่านจากโค้ด `src/assessment/repositories/schema.ts`; ตรงกับ `docs/schema.dbml:6-14,29-32`]

### `mbti_type_info` (`schema.ts:19-34`)
| คอลัมน์ | ชนิด | หมายเหตุ |
|---|---|---|
| `type_code` | text | PK |
| `golden_pair_type` | text NOT NULL | FK ไป `mbti_type_info.type_code` (`mbti_type_info_golden_pair_type_fk`) + check ไม่ใช่ตัวเอง (`mbti_type_info_golden_pair_not_self`) |
| `house` | text NOT NULL | ชื่อบ้านเป็นข้อความตรงๆ ในแถวของ type ไม่มีตารางบ้านแยก |

### `character` (`schema.ts:36-48`)
| คอลัมน์ | ชนิด | หมายเหตุ |
|---|---|---|
| `id` | integer | PK, `generatedAlwaysAsIdentity` |
| `mbti_type` | text NOT NULL | FK ไป `mbti_type_info.type_code`, unique (`character_mbti_type_unique`) → 1 ตัวละครต่อ type |
| `name` | text NOT NULL | |
| `image_url` | text NOT NULL | |
| `description` | text NOT NULL | |

### ตารางที่เกี่ยวข้อง: `mbti_type_compatibility` (`schema.ts:90-107`)
| คอลัมน์ | ชนิด | หมายเหตุ |
|---|---|---|
| `type_code` | text NOT NULL | FK ไป `mbti_type_info` · PK ร่วม |
| `other_type` | text NOT NULL | FK ไป `mbti_type_info` · PK ร่วม · check ไม่เท่า `type_code` |
| `kind` | enum `compatibility_kind` (`compatible`/`challenging`) NOT NULL | |

### ที่ schema "ไม่มีในปัจจุบัน" (ลิสต์เฉยๆ ตามที่ขอ ไม่ได้ออกแบบ และไม่ได้ยืนยันว่า Frontend ต้องใช้จริง)
[อ่านจากโค้ด: ไม่พบคอลัมน์เหล่านี้ใน `schema.ts` ทั้งไฟล์]
- สีประจำบ้าน: ไม่มีในปัจจุบัน (ใน DB) — `DESIGN.md:37-44` มีแค่สูตร hue คำนวณจาก `type_index` และระบุว่า "ยังไม่กำหนดสีแต่ละ type ตายตัว (รอ content stage)"
- ตราบ้าน/โลโก้บ้าน: ไม่มีในปัจจุบัน
- คำพูด/คำขวัญตัวละคร: ไม่มีในปัจจุบัน
- ชื่อ/ความหมายของ MBTI type (เช่น ชื่อเรียกของ type, คำอธิบาย type): ไม่มีในปัจจุบัน — หมายเหตุ: `.claude/CLAUDE.md` (Ubiquitous Language) นิยาม MbtiTypeInfo ว่า "ความหมายของแต่ละ type" แต่ตารางจริงมีแค่ `golden_pair_type` + `house`
- ตัวบ้านเป็นเอนทิตีแยก (id/ชื่อ/คำอธิบายบ้าน): ไม่มีในปัจจุบัน (`house` เป็น text)
- คำอธิบายบ้าน: ไม่มีในปัจจุบัน
- alt text ของรูป / รูปหลายขนาด / รูปประกอบอื่นนอกจาก `image_url` ตัวเดียว: ไม่มีในปัจจุบัน
- คำอธิบายสั้น/ยาวแยก, จุดแข็ง/จุดอ่อน, ข้อความอธิบายความเข้ากันรายคู่: ไม่มีในปัจจุบัน (`mbti_type_compatibility` มีแค่ `kind`)
- ฟิลด์แยกภาษา (ไทย/อังกฤษ): ไม่มีในปัจจุบัน (คอลัมน์เดียวต่อฟิลด์)

---

## 7) ข้อ 6: กลไก seed และวิธี reseed

### กลไก [อ่านจากโค้ด]
- ข้อมูลอยู่ที่ `src/assessment/repositories/seed-data.ts`: `MBTI_TYPES` (`:9-26`), `CHARACTERS` (`:28-33`), `COMPATIBILITY` (`:48-62`)
- ตัว insert: `src/assessment/repositories/seed-reference-data.ts:13-18` — 3 คำสั่ง insert ตามลำดับ types → character → compatibility **ทุกตัวต่อท้ายด้วย `.onConflictDoNothing()`** (`:16`, `:17`, `:18`) ไม่มี transaction (คอมเมนต์ `:5-10`)
- ผู้เรียก 2 ทาง: `bun run db:seed` → `src/assessment/repositories/seed.ts` (เปิด pool เอง, มี fallback connection string อยู่ในไฟล์ บรรทัด 8 ไม่คัดลอกค่ามาที่นี่); และ test global setup (`src/db/testing/global-setup.ts` ตามที่ `.claude/CLAUDE.md` หัวข้อ Tests อธิบาย) [ไม่ได้เปิด global-setup.ts อ่านซ้ำ รอบนี้อ้างตาม CLAUDE.md]
- scripts: `package.json` มี `db:seed` และ `db:setup` (= `db:migrate` แล้ว `db:seed`) [อ่านจากโค้ด `server/package.json`]
- migration ไม่ insert ข้อมูล: ค้น `INSERT` ใน `server/drizzle/*.sql` ไม่พบ [อ่านจากโค้ด]

### ผลที่ตามมา [วิเคราะห์ ยังไม่ทดสอบ]
- ถ้าแก้ข้อความใน `seed-data.ts` แล้วรัน `bun run db:seed` บนฐาน dev ที่ seed ไว้แล้ว **จะไม่มีแถวไหนเปลี่ยน**: `character` ชน unique `character_mbti_type_unique`, `mbti_type_info` ชน PK, `mbti_type_compatibility` ชน PK คู่ → ทั้งหมดถูกข้ามเงียบๆ
- บันทึกเดิมใน `.scratch/percentage-breakdown/HANDOFF.md:69` บอกว่า "แก้ที่ข้อมูล seed แล้ว `bun run db:seed`" — ขั้นตอนนี้ **ไม่พอ** สำหรับฐานที่มีข้อมูลอยู่แล้ว

### วิธี reseed (ข้อความเท่านั้น ไม่ได้รัน; ทางเลือกใดทางหนึ่ง)
ข้อจำกัด: `test_result` อ้าง `character.id` และ `mbti_type_info.type_code` ด้วย FK แบบ no action (`docs/schema.dbml:123-135`) และ `share_link` อ้าง `test_result` (restrict) → ลบตารางอ้างอิงตรงๆ ไม่ได้ถ้ายังมีผลการทดสอบ
1. **เริ่มฐาน dev ใหม่ทั้งก้อน (เสียข้อมูลทั้งหมดใน dev):** ลบ volume ของ Postgres dev (volume ชื่อ `mbti_pgdata` ใน `server/docker-compose.yml:13-14,21`; `bun run db:down` ปัจจุบัน **ไม่ลบ** volume — script เป็น `docker compose down` เฉยๆ; การลบ volume ต้องใช้ `docker compose down -v` หรือ `docker volume rm` ซึ่งชื่อจริงอาจมี prefix ของ compose → ตรวจด้วย `docker volume ls` ก่อน [ไม่ได้ตรวจ]) แล้ว `bun run db:up` และ `bun run db:setup`
2. **อัปเดตแถวเดิมด้วย SQL เอง (เก็บผลการทดสอบเดิม):** `UPDATE` แถวที่แก้ใน `character` / `mbti_type_info` (และ `mbti_type_compatibility` ถ้าแก้กฎ) ให้ตรงกับ `seed-data.ts` โดยไม่ลบแถว
3. **ล้างแล้ว seed ใหม่ (เสียผลการทดสอบ/ลิงก์แชร์เดิม):** ลบตามลำดับ FK: `share_link` → `test_result` → `mbti_type_compatibility` → `character` → `mbti_type_info` แล้วรัน `bun run db:seed`
- **ฐาน test `mbti_test`:** global-setup seed ทุกรอบด้วย `onConflictDoNothing` เหมือนกัน แถวเดิมจึงไม่เปลี่ยน ต้อง drop ฐานนั้นเองก่อน (เทสจะสร้างใหม่) — ความเสี่ยงนี้ถูกบันทึกแล้วที่ `.scratch/sharing/HANDOFF.md:130-135` และ `docs/adr/006-sharing-share-link-and-compare.md:91`
- เทส pure ที่อ่าน `seed-data.ts` จะเห็นค่าใหม่ แต่เทสที่อ่านจากฐานจะเห็นค่าเก่าถ้ายังไม่ reseed ฐาน test (ตาม `.scratch/sharing/HANDOFF.md:133`)

---

## 8) ข้อ 7: เทสที่ล็อกค่าเหล่านี้

### 7.1 เทสที่ล็อกข้อความ placeholder ตรงตัว (จะแดงเมื่อเปลี่ยนเนื้อหา) [อ่านจากโค้ด]
| ไฟล์:บรรทัด | เทส | ค่าที่ล็อก | อ่านจาก seed หรือไม่ |
|---|---|---|---|
| `src/assessment/public/public.test.ts:145-161` | `assessment public — S2 findResultAfterShareTokenCheck…` › `returns exactly mbtiType, character { name, imageUrl, description }, house, goldenPair` | ENFP: name `Type ENFP Placeholder`, imageUrl `/placeholder/enfp.png`, description `Type ENFP Placeholder description`, house `House ENFP Placeholder`, goldenPair `INFJ` (`:153-160`) | อ่านจากฐาน test (ค่าตรงตัวในเทส) → แดงเมื่อเปลี่ยน seed แล้ว reseed ฐาน |
| `src/share-view.test.ts:148-174` | `GET /share/:shareToken — AC1 the character is the result's matched character` › `matched_character_id points at another type's character → the share shows the same character as GET /results` | `own.character.name` ต้องเป็น `"Type ISTJ Placeholder"` (`:168`) | อ่านจากฐาน test → แดงเมื่อเปลี่ยนชื่อ ISTJ |
| `src/sharing/acl/shared-result-view.test.ts:10-14` | (fixture ของ ACL) | ENFP name/imageUrl/description/house placeholder | fixture ในไฟล์เอง ไม่อ่าน seed → **ไม่แดง** เมื่อเปลี่ยน seed (แต่ข้อความใน fixture จะล้าสมัย) |

### 7.2 เทสที่ล็อกค่า golden pair / กฎความเข้ากัน (แดงถ้าเปลี่ยนกฎ) [อ่านจากโค้ด]
- `src/assessment/controllers/submit-test.controllers.test.ts:80-97` › `POST /test/submit — AC1 guest submit succeeds` › `returns 201 with guestToken and the full result shape` ล็อก `mbtiType` ENFP และ `goldenPairType` `INFJ` (`:96-97`)
- `src/share-compare.test.ts:121-124,147,162` ล็อกตัวอย่างป้าย: ENFP↔INFJ `GOLDEN_PAIR`, ENFP↔INFP `COMPATIBLE`, ENFP↔ISTJ `CHALLENGING`, ENFP↔ENTP `NEUTRAL`
- `src/assessment/repositories/reference-data.test.ts`:
  - `has exactly 96 rows: 32 compatible + 64 challenging` (`:101-109`)
  - `stores sample pairs in both directions` (`:111-126`): INFJ↔INFP compatible, INFJ↔ISTP challenging
  - `every type has at least one compatible and one challenging type` (`:151-160`)
  - `MbtiTypeCompatibility constraints (Hardening H1)` (`:186-207`) ใช้ INFJ→INFP (ต้องเป็น compatible) และ INFJ→ENFP (ต้องไม่มีแถว เพราะเป็น golden pair)
  - `never lists a golden pair as compatible or challenging` (`:128-136`), `is stored in both directions` (`:138-149`)
- `src/assessment/controllers/get-result-cache.controllers.test.ts:148-149`: ENFP ต้องมี `compatibleTypes` และ `challengingTypes` อย่างน้อยหนึ่งตัว

### 7.3 เทสที่อ่าน `seed-data.ts` ตรงๆ [อ่านจากโค้ด; ค้น `seed-data` ทั้ง repo]
- `src/compatibility-label.test.ts:5` import `COMPATIBILITY`, `MBTI_TYPES`:
  - `compare label — AC3 symmetric` › `label(A,B) equals label(B,A) for all 256 type pairs (seed facts)` (`:54-66`) ล็อกความสมมาตร
  - `compare label — AC4 pins the seed` › `256 pairs → SAME_TYPE 16, GOLDEN_PAIR 16, COMPATIBLE 32, CHALLENGING 64, NEUTRAL 128` (`:69-84`) ล็อกจำนวนรวม
  - `compare label — AC2 decision order` (`:27-52`) เป็นเคสสังเคราะห์ ไม่ผูกกับ seed (มีคอมเมนต์ DO NOT DELETE `:24-26`)
- ไฟล์อื่นที่ import `seed-data`: เฉพาะ `seed-reference-data.ts:2` (โค้ดจริง) ไม่พบเทสอื่นอ่านตรง [อ่านจากโค้ด]

### 7.4 เทสที่อ่านค่าจากฐาน ไม่ล็อกข้อความ (ปลอดภัยเมื่อเปลี่ยนเนื้อหา แต่ต้อง reseed ฐาน test)
- `get-result.controllers.test.ts:69-137,311-317` (เทียบกับค่าที่ query จากตาราง), `submit-test.controllers.test.ts:106-120` (`returns the character stored for that type in the reference data`), `list-results.controllers.test.ts:73-78,161` (`characterOf`)
- `reference-data.test.ts:45-51` › `every type has a non-empty house` และ `:53-59` (house อยู่ที่ `mbti_type_info` ไม่อยู่ที่ `character`) — ล็อกโครงสร้าง ไม่ล็อกข้อความ

### 7.5 ข้อกำหนดที่เนื้อหาจริงต้องผ่านอยู่แล้ว (จากเทสที่มี)
- `submit-test.controllers.test.ts:279-282` (`different answers → different character`): `a.character.name` ต้องไม่เท่า `b.character.name` → ชื่อตัวละครของคนละ type ต้องไม่ซ้ำกัน [อ่านจากโค้ด]
- `character_mbti_type_unique` → หนึ่งตัวละครต่อ type (เทส `reference-data.test.ts:63-69`)
- ฟิลด์ทุกตัว NOT NULL → ห้ามเว้นว่างเป็น null (ค่าสตริงว่างไม่ถูกกันที่ schema ยกเว้น `house` ที่เทสกัน `''` ที่ `reference-data.test.ts:45-51`; `name`/`image_url`/`description` ว่างได้ตามโค้ดปัจจุบัน [วิเคราะห์ ยังไม่ทดสอบ])

### 7.6 COMPAT_CACHE_KEY_VERSION: ต้อง bump ไหม
- ค่าปัจจุบัน `"v1"` ที่ `src/assessment/services/compatibility-cache.ts:8`; กฎ `.claude/CLAUDE.md` หัวข้อ Cache: แก้ seed ของ `mbti_type_compatibility` เมื่อไหร่ **ต้อง bump** (v1 → v2)
- สิ่งที่แคชเก็บ: เฉพาะ `{ otherType, kind }[]` ของ type นั้น (`compatibility-cache.ts:24-29`; ผ่าน `getResult` ที่ `get-result.services.ts:71-78`) [อ่านจากโค้ด]
- ดังนั้น [วิเคราะห์ ยังไม่ทดสอบ]:
  - แก้ **ชื่อบ้าน / ชื่อตัวละคร / คำอธิบาย / รูป / golden pair → ไม่ต้อง bump** (ไม่อยู่ในแคช อ่านจาก DB ทุกครั้ง)
  - แก้ **ตารางความเข้ากัน (`COMPATIBILITY` / กฎ compatible-challenging) → ต้อง bump** เพื่อให้ค่าเก่าในแคชเข้าไม่ถึง (TTL 24 ชม. `compatibility-cache.ts:14` เป็นแค่ตาข่ายนิรภัย)
- ถ้า bump ต้องแก้เทสที่ฮาร์ดโค้ดคีย์ `v1`: `src/assessment/controllers/get-result-cache.controllers.test.ts:39` (`keyOf`) และ `:253` (regex `^type-compat:v1:…$`) [อ่านจากโค้ด]
- `src/cache/upstash-cache.test.ts:20,22,54,58` ใช้สตริง `type-compat:v1:ENFP` เป็นข้อมูลทดสอบอิสระ ไม่ผูกกับค่าจริง → ไม่ต้องแก้ [วิเคราะห์ ยังไม่ทดสอบ]
- ไม่มีเทสที่ตรวจว่า seed ของ compatibility กับเวอร์ชัน key เปลี่ยนคู่กัน (เป็นกฎที่พึ่งคนจำ) [วิเคราะห์ ยังไม่ทดสอบ]

---

## 9) ข้อ 8: ที่อื่นใน repo ที่พูดถึงเนื้อหา (มีบันทึกว่าชั่วคราวไหม)

ผลรวม: **มีบันทึกชัดเจนว่าเป็นของชั่วคราว รอ "content stage" ทุกจุด** [อ่านจากโค้ด/เอกสาร]

| ที่ | ข้อความ/สาระ |
|---|---|
| `src/assessment/repositories/seed-data.ts:1-2,4,8,41` | "Placeholder reference data… Real names/descriptions/compatibility content arrive in the content stage"; `TODO: placeholder logic ชั่วคราว รอ content design จริง`; "placeholder names" |
| `.scratch/submit-test/issues/01-seed-mbti-reference-data.md:5` | "placeholder content ก่อนได้ — ชื่อ/คำบรรยายจริงรอ content stage" |
| `.scratch/submit-test/HANDOFF.md:21,29,34` | 16 character (placeholder); golden/compat ใช้ logic placeholder ชั่วคราว (`TODO`); `image_url`/`house` NOT NULL + ค่า placeholder |
| `.scratch/view-result/HANDOFF.md:18` | `house` ย้ายไป `MBTI_TYPES` ครบ 16 (ค่าเดิม `House <TYPE> Placeholder`) |
| `.scratch/percentage-breakdown/HANDOFF.md:69` | "ตาราง `character` ยังเป็น placeholder ทั้ง 16 แถว… ไม่มีไฟล์รูป แก้ที่ข้อมูล seed แล้ว `bun run db:seed`" (ขั้นตอนไม่ครบ ดูข้อ 7) |
| `.scratch/sharing/HANDOFF.md:130-135,170` | ความเสี่ยง seed ฐาน test (`onConflictDoNothing`); ความเข้ากันเป็นกฎ placeholder (TODO รอ content design จริง) เทสล็อกแค่จำนวนรวม/สมมาตร/คู่ตัวอย่าง |
| `docs/adr/006-sharing-share-link-and-compare.md:91` | ฐาน test ไม่อัปเดตแถวเดิมเมื่อแก้ seed |
| `DESIGN.md:37` | สีประจำบ้านแต่ละ type "ยังไม่กำหนดตายตัว (รอ content stage)" |
| `docs/adr/005-test-scoring-methodology.md:18` และ `src/assessment/services/question-bank.ts:12` | ข้อความ**คำถาม**เป็น placeholder รอ content stage (ไม่ใช่บ้าน/ตัวละคร แต่อยู่ stage เดียวกัน) |
| `.claude/CLAUDE.md` (โปรเจกต์) | **ไม่มี**บันทึกว่าตัวละคร/บ้านเป็นของชั่วคราว มีแค่นิยาม Character / MbtiTypeInfo ใน Ubiquitous Language |

ข้อสังเกตเพิ่ม:
- `.scratch/submit-test/HANDOFF.md:20` อ้างพาธ seed เก่า `assessment/db/seed-data.ts`; ปัจจุบันไฟล์อยู่ที่ `assessment/repositories/` (ย้ายแล้วตาม `:107` ของไฟล์เดียวกัน) [อ่านจากโค้ด]
- ไม่พบ ADR ที่ตัดสินใจเรื่องเนื้อหาตัวละคร/บ้าน (ค้น `character|ตัวละคร|house|บ้าน|เนื้อหา` ใน `docs/adr/` พบเฉพาะ ADR-005 (คำถาม) และ ADR-006 (รูปทรง response)) [อ่านจากโค้ด]
- ไม่พบ ticket เนื้อหา (content stage) ใน `.scratch/` ที่เปิดไว้แล้ว [อ่านจากโค้ด: รายการไฟล์ใต้ `.scratch/` ไม่มีโฟลเดอร์ content ก่อนไฟล์นี้]

---

## 10) ไม่ได้ตรวจ / ไม่รู้

- ไม่ได้รัน DB, endpoint, เทส, `bun run verify` → ไม่รู้เนื้อหาจริงในฐาน dev/test ตอนนี้ (อาจต่างจาก seed ถ้าเคยแก้มือ) รู้แค่ตามโค้ดใน repo [ไม่รู้]
- ไม่ได้เปิด `server/.env` และไม่ได้พิมพ์ค่าเชื่อมต่อใดๆ (ตามกฎ) — `seed.ts` มี fallback connection string ในโค้ด ไม่ได้คัดลอกมา
- ไม่ได้อ่าน `src/db/testing/global-setup.ts` ซ้ำรอบนี้ — เรื่อง "global-setup เรียก seed ทุกรอบ" อ้างตาม `.claude/CLAUDE.md` หัวข้อ Tests และ `.scratch/sharing/HANDOFF.md:130-135`
- Frontend ไม่อยู่ใน repo นี้ → ไม่รู้ว่าอ้าง path `/placeholder/*.png` ที่ไหน, host รูปที่ไหน, หรือใช้ฟิลด์ใดจริง [ไม่รู้]
- ไม่รู้ว่ามี asset นอก repo (CDN/storage/งานออกแบบ) หรือไม่ [ไม่รู้]
- ไม่ได้ตรวจประวัติ git ว่าเคยมีเนื้อหา/รูปจริงมาก่อนหรือไม่ [ไม่รู้]
- ไม่ได้อ่านเนื้อ `docs/deps.html` และ `docs/architecture.md` (กราฟ dependency ที่สร้างอัตโนมัติ ไม่เกี่ยวกับเนื้อหา)
- ไม่ได้ตรวจชื่อ volume จริงของ Docker หลังมี prefix ของ compose และไม่ได้ลองขั้นตอน reseed ทั้ง 3 วิธี (เป็นข้อความจากการวิเคราะห์เท่านั้น)
- ไม่ได้ตรวจเทสอื่นนอกรายการที่ grep เจอ (`placeholder`, `Placeholder`, `/placeholder/`, `House XXXX`, `Type XXXX`, `seed-data`, `compatCacheKey`) — อาจมีเทสที่ล็อกค่าด้วยรูปแบบอื่น
- **`HANDOFF.md` ไม่ได้อัปเดต:** `.claude/CLAUDE.md` หัวข้อ Session Management ให้อัปเดต HANDOFF ก่อนจบ session แต่คำสั่งงานนี้จำกัดไฟล์ที่เขียนได้ไว้ที่ไฟล์นี้ไฟล์เดียว จึงยังไม่ได้สร้าง/แก้ `.scratch/content-1/HANDOFF.md` — รอผู้ใช้ตัดสินใจ
- นอกขอบเขตรอบนี้ (ไม่ได้ทำ ตามคำสั่ง): ตัดสินใจเนื้อหาจริง, เสนอชื่อตัวละคร/บ้านใหม่, สร้างรูป, แก้ seed
