# HANDOFF — fe-epic-1

- ticket: CONTENT-2 ใส่รูปตัวละครจริง 16 ตัว
- สถานะ: เสร็จรอ commit (ยังไม่ commit) · `bun run verify` เขียวทั้ง server (710 เทส 44 ไฟล์) และ client (150 เทส 15 ไฟล์) · ปิด dev server, preview, Chrome, Postgres แล้ว
- ตัดสินใจใหม่: ดู `decisions.md` หัวข้อ CONTENT-2 · รูปอยู่ `client/public/characters/` · 12 ไฟล์ตัดขอบล่าง+ขยายเป็น 900×1200 (ผู้ใช้เลือก) · seed ชี้ `/characters/<type>.webp` · เทสล็อก `seed-images.test.ts`
- หนี้หรือความเสี่ยง:
  - DB ที่มีอยู่แล้ว (รวม production ในอนาคต) ต้องรัน `bun run db:seed` เอง · ให้ deploy client (มีไฟล์รูป) ก่อนหรือพร้อมกับ seed · DB dev ในเครื่อง seed แล้ว 16/16
  - ทุก request รูปผ่าน Worker ก่อน (`runWorkerFirst: "/*"`) และ header เป็น `max-age=0, must-revalidate` (เห็นใน preview ในเครื่อง)
  - 12 รูปถูกขยาย 1.08 เท่า นุ่มกว่าต้นฉบับเล็กน้อย
  - ข้อความเก่าที่ยังไม่แก้ (นอกขอบเขต): `docs/architecture.md:15` (ยังบอกว่าไม่มีไฟล์) · `DESIGN.md:205` (รูปทดลอง 2 ตัว) · คอมเมนต์ใน `character-image.tsx` (บอกว่าไฟล์ยังไม่มี)
  - `.scratch/fe-epic-1/trial-images/` ยัง untracked (ต้นฉบับ ~3.25 MB)
  - Biome ตั้งค่าที่ `server/` เท่านั้น ไม่ครอบ `client/`
  - ปุ่ม "ไปทำแบบทดสอบ" เป็น `<button>` ที่ `router.push` ไม่ใช่ลิงก์ · ถ้าเอา `ButtonLink` ต้องถามก่อน
  - หน้าผลยังไม่มีสีบ้าน/แสงเรือง/ปุ่มแชร์ (F1-3 / Epic 4) · ไม่มี `--color-house`
  - ส่งซ้ำหลังเน็ตหลุดอาจได้ผลซ้ำ 2 แถว (submit ไม่มี idempotency)
  - เบราว์เซอร์ที่เก็บ token ไม่ได้: ส่งแล้วเห็นผลในรอบนั้น แต่รีเฟรชแล้ว "ไม่พบผลนี้" (ยอมรับ)
  - ผล guest เก่าเก็บ token แยกตาม resultId ใน localStorage ไม่ลบเอง (ตั้งใจ ไว้ claim ใน Epic 2)
  - DB dev ในเครื่องมีผลทดสอบเพิ่มจากการลองจริง (รอบนี้ INTJ 1, ESFP 1)
  - ไม่ได้ลองฟอนต์/เลื่อนบนมือถือจริง
  - `/` ยัง redirect ไป `/quiz` · F1-4 เปลี่ยนเป็นประตู
  - contrast ของปุ่มปิดใช้งานและขนาด/เลย์เอาต์ยังไม่มีเทสอัตโนมัติ
- งานเสี่ยง: ใช่ (seed) · มีแผนและอนุมัติก่อนแก้ · ไม่แตะ schema/migration
- ทำต่อ: F1-3 กาชา reveal · F1-4 ประตู intro · F1-5 e2e

## หลักฐาน CONTENT-2
- TDD แดงก่อน 2 จังหวะ: path เก่า `expected '/placeholder/infj.png' to be '/characters/infj.webp'` → หลังแก้ seed `no file for /characters/<type>.webp in client/public` ครบ 16 → หลังวางรูป 23/23
- ไฟล์รูป 16 ไฟล์ 900×1200 WebP รวม 3,251,624 bytes
- build + `vite preview` (workerd ในเครื่อง ไม่ deploy): 16 ไฟล์ 200 `image/webp` ตรงทุก byte · ชื่อที่ไม่มีได้ 404
- หน้าผล INTJ, ESFP ที่ 360×700: `naturalWidth` 900×1200 · ไม่มีรูปสำรอง · ไม่เลื่อนแนวนอน
- screenshot: `.scratch/fe-epic-1/screenshots/{INTJ,ESFP}-360x700.png`
