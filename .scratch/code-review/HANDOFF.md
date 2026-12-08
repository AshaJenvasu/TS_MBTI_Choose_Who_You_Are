# Code review backend: HANDOFF

## Session 2026-12-03
- แผน 10 ข้อ (0-9) อนุมัติแล้ว: รีวิวและรายงานเท่านั้น ไม่แก้โค้ด ไม่ commit จบแต่ละข้อแล้วหยุดรอคำสั่ง
- รายงาน: `.scratch/code-review/REPORT.md`
- ข้อ 0: เสร็จ `verify` เขียว (31 ไฟล์ 518 เทส), audit 1 moderate (finding B-1)
- ข้อ 1: เสร็จ (1-1 และ 1-2 เป็น Medium, ที่เหลือ Low)
- ข้อ 2: เสร็จ (2-1 Medium, ที่เหลือ Low)
- ข้อ 3: เสร็จ (3-1 และ 3-2 Medium, ที่เหลือ Low, 2-5 ยืนยันเป็น 3-4)
- ข้อ 4: เสร็จ (มีแค่ Low: 4-1, 4-2)
- ข้อ 5: เสร็จ (มีแค่ Low: 5-1, 5-2, 5-3)
- ข้อ 6: เสร็จ (มีแค่ Low: 6-1, 6-2)
- ข้อ 7: เสร็จ (7-1, 7-2 Medium ควรแก้ก่อนเปิดสาธารณะ, 7-3, 7-4 Low)
- ข้อ 8: เสร็จ (8-1 Medium เรื่อง Neon HTTP กับ transaction, ที่เหลือ Low)
- ข้อ 9: เสร็จ สรุป Medium 8, Low 23, ไม่มี Critical/High
- รีวิวจบแล้ว ยังไม่แก้โค้ด ไม่ได้ commit
- ถัดไป: ผู้ใช้เลือกข้อที่จะแก้ (เสนอเริ่มกลุ่ม "แก้ได้เลย": 1-2, 1-3, 1-1, 7-2, 7-3) แล้วออก ticket

### รอบแก้กลุ่มแรก (session เดียวกัน, 2026-12-03)
- เสร็จ: 1-2, 1-3, 1-1, 7-2, 7-3 · `verify` เขียว (33 ไฟล์ 545 เทส) · **ยังไม่ commit**
- contract เปลี่ยน: 413 `PAYLOAD_TOO_LARGE`, 415 `UNSUPPORTED_MEDIA_TYPE`, 404 `NOT_FOUND`; เทสล็อกรายการ status ของ submit อัปเดตตาม
- อัปเดต ADR-006 บรรทัด 415 แล้ว
- ยังไม่ได้แก้: หัวข้อ CURRENT FEATURE ใน `.claude/CLAUDE.md` ยังพูดถึงช่อง 415 ว่าค้าง (รอผู้ใช้สั่ง)
- ถัดไป: ผู้ใช้รีวิวและ commit แล้วเลือกกลุ่ม "ก่อนเริ่มหน้าบ้าน" (3-1, 3-3, 4-2, CORS, 5-1)

### รอบแก้กลุ่มสอง (session เดียวกัน, 2026-12-03)
- กลุ่มแรก commit แล้ว (`5047ff2`)
- เสร็จ: 3-1, 3-3, 5-1 · `verify` เขียว (35 ไฟล์ 579 เทส) · **ยังไม่ commit**
- contract เปลี่ยน: `/api/auth/*` นอก `AUTH_ENDPOINTS` ได้ 404; `get-session` ไม่มี `token`/`ipAddress`/`userAgent`
- อัปเดต `.claude/CLAUDE.md` (CURRENT FEATURE, หัวข้อ Auth endpoints) ตามที่ผู้ใช้สั่ง
- ค้าง: ผู้ใช้ลอง sign-in กับ Google จริงที่ `/dev/auth-test` (sign in, get session, sign out)
- ถัดไป: ตัดสินใจ 4-2 (`GET /questions`) และ CORS/origin ของหน้าบ้าน

### รอบ origin เดียว + /api + questions (session เดียวกัน, 2026-12-03)
- กลุ่มสองก่อนหน้า commit แล้ว (`2bc9679`)
- เสร็จ: ย้ายทุก route ไป `/api`, ล็อกไม่มี CORS, `GET /api/questions`, ADR-007 · `verify` เขียว (38 ไฟล์ 630 เทส) · **ยังไม่ commit**
- contract เปลี่ยน: path เดิมได้ 404; route dev อยู่ที่ `/api/doc`, `/api/scalar`, `/api/dev/auth-test`
- mutation (คืนแล้ว): ถอด `requireAuth` ของ `GET /api/results` → `api-prefix.test.ts` แดง (500 แทน 401); ใส่ `cors()` → `no-cors.test.ts` แดง 18 เคส
- **หนี้ (บล็อก deploy):** ข้อความคำถามจริง 24 ข้อ ตอนนี้เป็น `Placeholder question N` เป็นขั้นแยก ต้องถามผู้ใช้ก่อนเริ่ม
  - หมายเหตุ 2026-12-04: ข้อความคำถามจริง 24 ข้อใส่แล้ว หนี้ข้อบนปิดเมื่อ commit งานนี้
- **หนี้ของกลุ่ม 3 (rate limit):** ต้องอ่าน IP จริงหลัง proxy เชื่อเฉพาะ header ที่ proxy ตั้ง และตั้ง `advanced.ipAddress` ของ Better Auth ด้วย
- ค้าง: ผู้ใช้ลอง Google sign-in จริงที่ `/api/dev/auth-test`
- ถัดไป: กลุ่มก่อน deploy (8-1, 2-1, 7-1, 3-2)

### ข้อ 2-1 seed เป็น upsert (session เดียวกัน, 2026-12-03)
- รอบก่อนหน้า commit แล้ว (`2eea4b9`)
- เสร็จ: upsert + transaction + ตรวจคีย์หลัง seed · `verify` เขียว (39 ไฟล์ 639 เทส) · **ยังไม่ commit**
- พฤติกรรมใหม่: `seed-data.ts` เป็นแหล่งความจริง ค่าที่แก้มือในฐานถูกเขียนทับ · `character.id` คงเดิม · ไม่ลบแถว · `db:seed` จบด้วย exit 1 เมื่อคีย์ไม่ตรง (seed สำเร็จแล้ว)
- รัน `db:seed` กับฐาน dev แล้ว (ผู้ใช้สั่ง): exit 0, ข้อมูลอ้างอิง 16/16/80 ตรง seed, `character.id` และจำนวนแถวข้อมูลผู้ใช้เท่าเดิม
- ไม่มีการรัน seed อัตโนมัติบน production และห้ามเพิ่ม

#### ข้อควรทำตอน deploy
- ถ้าความเข้ากันใน seed เปลี่ยน: ขยับ `COMPAT_CACHE_KEY_VERSION` และ **seed ฐานก่อน แล้วค่อย deploy โค้ดที่ใช้ key ใหม่** ถ้าสลับกัน key ใหม่จะแคชค่าเก่าได้ถึง 24 ชม. (`type-compat:v2:<TYPE>`)
- รูปตัวละคร: เมื่อรูปเสร็จ ให้แก้ `image_url` ใน `seed-data.ts` ไม่แก้มือในฐาน (seed จะเขียนทับ) **path จริงต้องเสร็จก่อน deploy** ตอนนี้เป็น `/placeholder/...`

#### เงื่อนไขของ ③ (กลุ่มก่อน deploy, 8-1)
- seed ใช้ `drizzle-orm/node-postgres` (`pg`) ซึ่งรองรับ transaction driver ของ production ต้องรองรับ interactive transaction ทั้ง claim และ seed (Neon HTTP ไม่รองรับ)
- ไม่แน่ใจ: ยังไม่ได้ทดสอบ `db:seed` กับฐาน Neon จริง

#### พบนอกขอบเขต (รอถามผู้ใช้ ยังไม่แก้)
- `db:seed` ไม่ได้ดัก error ถ้าต่อฐานไม่ได้หรือ URL ผิดรูป ข้อความจาก driver จะออกตรงๆ ไม่แน่ใจว่ามีกรณีที่พิมพ์ URL ออกมาหรือไม่ (ยังไม่ได้ทดสอบ)

## Session ใหม่ (2026-12-03): `db:seed` ไม่พิมพ์ข้อมูลจาก `DATABASE_URL` เมื่อต่อฐานไม่ได้
- 2-1 commit แล้ว (`b411761`) · ก้อนนี้ปิดข้อ "พบนอกขอบเขต" ของ `db:seed` ด้านบน · **ยังไม่ commit**
- ทดลองด้วยค่าปลอมก่อนแก้: รหัสผ่านและ URL ไม่หลุดในกรณีที่ลอง แต่**โฮสต์หลุด** (พอร์ตปิด, โฮสต์ `.invalid`, percent encoding เสีย) และ**ชื่อผู้ใช้หลุด** (รหัสผ่านถูกปฏิเสธ)
- แก้: `seed.ts` พิมพ์แค่ `db:seed failed (code: X)` แล้ว exit 1 (`X` เฉพาะค่าที่ตรง `^[A-Z0-9_]+$` นอกนั้น `UNKNOWN`) · เทส `seed-error-output.test.ts` · mutation แล้วแดง 5/5 และคืนค่าแล้ว
- `verify` เขียว (40 ไฟล์ 644 เทส)
- ข้อจำกัด: ถ้าขั้นตรวจคีย์ล้มหลัง seed commit แล้ว จะขึ้น `db:seed failed` ทั้งที่ข้อมูลเขียนไปแล้ว (รันซ้ำได้) · event `error` ของ pool ตอน connection ว่างยังไม่ได้ดักและไม่ได้ทดสอบ

### สคริปต์อื่นที่ต่อฐาน (จดไว้ ยังไม่แก้)
- `db:migrate`: ลองกรณีพอร์ตปิดกรณีเดียว (drizzle-kit 0.31.11 รันด้วย node, config สำเนาใน scratch ที่ไม่มี fallback) โฮสต์/ผู้ใช้/รหัส/URL ไม่หลุด, exit 1 แต่ไม่บอกสาเหตุเลย · ยังไม่ได้ลอง DNS ล้ม, รหัสผิด, URL ผิดรูป
- `dev.ts` (อ่านโค้ดอย่างเดียว): ไม่ต่อฐานตอนสตาร์ท แต่ error ตอน request เข้า `console.error(redactForLog(err))` ซึ่งปิดแค่ query params และยังเก็บ message ของ driver (`errors.ts`) จึงน่าจะมีโฮสต์/ชื่อผู้ใช้ใน log ของ server ได้ ไม่ถึง client · ยังไม่ได้ทดสอบ · ควรดูก่อน deploy
- `generate-erd.ts` (อ่านโค้ดอย่างเดียว): ไม่ต่อฐาน

## หมายเหตุ 2026-12-08: รายการที่แก้แล้ว (ย้ายจาก CURRENT FEATURE ใน `.claude/CLAUDE.md`)
- แก้แล้ว: 1-1, 1-2, 1-3, 7-2, 7-3, 3-1, 3-3, 5-1, 4-2, 7-5 (4-2 และ 7-5 คือรอบ origin เดียว + `/api` + questions ด้านบน)
