# 📒 decisions.md · fe-epic-1

## 🔴 ผู้ใช้ตัดสิน
- 14 ธ.ค. 2026 · F1-1 สร้าง `shared/ui/button.tsx` + `shared/ui/design-screen.tsx` · เงื่อนไข: (1) จดชุด variant/state ของปุ่มลง `DESIGN.md` ก่อนสร้างปุ่ม (2) `design-screen` render ปุ่มตัวจริงจาก `shared/ui` ไม่ก๊อป class (3) พิสูจน์ด้วย production build ว่า `/design` เปิดไม่ได้ · คำตอบในแชท F1-1
- 14 ธ.ค. 2026 · เพิ่ม script `verify` (test + typecheck) ใน `client/package.json` · ทำใน F1-2 ยังไม่ทำตอนนี้ · client ยังไม่มี script นี้ (มีแค่ของ server) · คำตอบในแชท F1-1
- 14 ธ.ค. 2026 14:06 · จำคำตอบร่างไว้ในเครื่อง (AC18–20) · รีเฟรชกลางทางแล้วไม่ต้องตอบใหม่ · คำตอบในแชท Epic 1

## 🟡 ตัดสินแทน (แก้ได้)
- 14 ธ.ค. · สลับลำดับคำถามที่หน้าบ้านแบบตายตัว · ไม่เจอแกนเดียวกันติดกัน 6 ข้อ และเทสง่าย · โน้ต 4 ธ.ค. (ต้องเช็กลำดับจริงกับโค้ด)
- 14 ธ.ค. · เก็บ guest token แยกตาม `resultId` ใน localStorage · ทำหลายรอบแล้วผลเก่ายัง claim ได้ใน Epic 2 · โน้ต FE Epic 1
- 14 ธ.ค. · คำตอบร่างเก็บใน localStorage โดยอ้างตาม question id · อยู่รอดแม้ปิดแท็บ และการสลับลำดับไม่กระทบ · AC18
- 14 ธ.ค. · ธีมบ้านครอบหน้า + การ์ดผลลัพธ์อยู่ใน F1-3 · เป็นจุดว้าวที่ตกลงแล้วแต่รายการ ticket ไม่ได้ระบุ · หน้า Frontend (ทิศทาง)

- 14 ธ.ค. · F1-1 route `/quiz` = หน้าแบบทดสอบ, `/` redirect ไป `/quiz` จน F1-4 เอาประตูมาแทน · ไม่ต้องย้ายหน้าซ้ำ และไม่มีหน้าตาย
- 14 ธ.ค. · F1-1 สลับลำดับด้วย stride ตามตำแหน่งใน list (k → (k%6)*4 + ⌊k/6⌋) ไม่ผูกกับ id/แกนของ server · length ≠ 24 คืนลำดับเดิม
- 14 ธ.ค. · F1-1 ไม่ auto-advance + ปุ่มก่อนหน้า/ถัดไป · ลูกศรคีย์บอร์ดของ radio จะเลือกแล้วเด้งไปข้อถัดไปทันทีไม่ได้
- 14 ธ.ค. · F1-1 ปุ่มส่งโชว์ทุกข้อ ปิดจนครบ + บอกเหลือกี่ข้อ · ยังไม่ยิง API (F1-2)
- 14 ธ.ค. · F1-1 ตัวเลือกคำตอบเป็น native radio ใน radiogroup · คีย์บอร์ด (AC4) ได้จากเบราว์เซอร์
- 14 ธ.ค. · F1-1 draft key `mbti:quiz-draft:v1` เก็บเฉพาะ answers · ตำแหน่ง/ความคืบหน้าคำนวณจากมัน อ่านหลัง mount กัน hydration mismatch
- 14 ธ.ค. · F1-1 logic ล้วนอยู่ `features/assessment/hooks/`, zod ของ draft อยู่ `schemas/` · กฎโฟลเดอร์ feature อนุญาตแค่ 4 โฟลเดอร์
- 14 ธ.ค. · F1-1 `/design` โชว์ hover/pressed แบบกดได้จริง, disabled/loading แบบ static · ไม่ฝืนบังคับ :hover
- 14 ธ.ค. · F1-1 แก้ `.claude/CLAUDE.md` 2 จุดที่อ้าง `questions-smoke` หลังลบ · ไม่งั้นข้อความเท็จ
- 14 ธ.ค. · F1-1 `client/rules.test.ts` ล็อกกฎด้วยเครื่อง (ไม่มี route `/api`, ไม่มี hex ใน tsx, smoke หาย) · แบบเดียวกับ `server/src/dependency-rules.test.ts`

## ⚠️ Known gap
- ส่งซ้ำหลังเน็ตหลุดอาจได้ผลซ้ำ 2 แถว · submit ไม่มี idempotency (โน้ต SHAPE-1 2 ธ.ค.) และรอบนี้ไม่แก้ backend
