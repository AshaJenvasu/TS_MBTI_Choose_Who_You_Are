# HANDOFF — fe-epic-1

- ticket: F1-3 กาชา reveal + สีบ้านสาด (AC12–AC15)
- สถานะ: เสร็จรอ commit (ยังไม่ commit) · `cd client && bun run verify` เขียว 177 เทส 17 ไฟล์ · ลองจริงกับ API + Postgres ในเครื่องผ่าน Chrome headless ทั้งปกติและ reduced motion · ปิด dev server, Chrome, Postgres แล้ว
- ตัดสินใจใหม่: ดู `decisions.md` หัวข้อ F1-3
- หนี้หรือความเสี่ยง:
  - เช็กลิสต์ว้าว: ยังไม่มีปุ่มแชร์ (Epic 4) · ยังไม่ได้ให้เพื่อน 3 คนลอง
  - ยังไม่ได้ลองบนมือถือจริงหรือเครื่องสเปกต่ำ (อนิเมชัน 3D, `dvh`, ฟอนต์)
  - Windows เครื่องนี้ปิด animation effects · จะดูพิธีเต็มในเบราว์เซอร์ต้องเปิดที่ Settings > Accessibility > Visual effects หรือ DevTools > Rendering > prefers-reduced-motion: no-preference
  - "ภาพ/จังหวะ" (ประกายไม่บังข้อความ, หลังไพ่พอดีจอ, เส้นระเบิดแสง, 6 วิ) ไม่มีเทสอัตโนมัติ
  - แตะข้ามแล้วสีพื้นยังไล่สีต่อไม่เกินราว 1 วิ
  - DB dev ในเครื่องมีผลทดสอบเพิ่มจากการลองจริง
  - DB ที่มีอยู่แล้ว (รวม production ในอนาคต) ต้องรัน `bun run db:seed` เอง · deploy client (มีไฟล์รูป) ก่อนหรือพร้อมกับ seed
  - ทุก request รูปผ่าน Worker ก่อน (`runWorkerFirst: "/*"`) และ header เป็น `max-age=0, must-revalidate`
  - 12 รูปถูกขยาย 1.08 เท่า นุ่มกว่าต้นฉบับเล็กน้อย
  - `.scratch/fe-epic-1/trial-images/` ยัง untracked (~3.25 MB)
  - Biome ตั้งค่าที่ `server/` เท่านั้น ไม่ครอบ `client/`
  - ปุ่ม "ไปทำแบบทดสอบ" เป็น `<button>` ที่ `router.push` ไม่ใช่ลิงก์ · ถ้าเอา `ButtonLink` ต้องถามก่อน
  - ส่งซ้ำหลังเน็ตหลุดอาจได้ผลซ้ำ 2 แถว (submit ไม่มี idempotency)
  - เบราว์เซอร์ที่เก็บ token ไม่ได้: ส่งแล้วเห็นผลในรอบนั้น แต่รีเฟรชแล้ว "ไม่พบผลนี้" (ยอมรับ)
  - ผล guest เก่าเก็บ token แยกตาม resultId ใน localStorage ไม่ลบเอง (ตั้งใจ ไว้ claim ใน Epic 2)
  - `/` ยัง redirect ไป `/quiz` · F1-4 เปลี่ยนเป็นประตู
  - contrast ของปุ่มปิดใช้งานยังไม่มีเทสอัตโนมัติ (สีบ้าน 4 บ้านมีแล้วใน `rules.test.ts`)
  - หัว CURRENT FEATURE ใน `.claude/CLAUDE.md` ยังบอกว่าถัดไปคือ F1-2
- งานเสี่ยง: ไม่ (ไม่แตะ server, schema, auth, config, cache)
- ทำต่อ: F1-4 ประตู intro · F1-5 e2e

## หลักฐาน F1-3 (เครื่อง dev, Chrome headless 360×700 ถ้าไม่บอก)
- เทสแดงก่อน: ลำดับสถานะ `expected 'waiting' to be 'ready'` · หน้าจอ reveal 14/14 · contrast `globals.css has no /color-mix(...)/` · ส่งอีกครั้ง `Unable to find role="alert"`
- ส่งคำตอบถึงไพ่พร้อมพลิก 0.7–1.2 วิ (มีพื้นขั้นต่ำ 600ms) + พลิก 0.4 วิ · รูปค้างไม่ตอบ 3.1 วิ · รูปโหลดพัง 0.7 วิ · ไม่รวมเวลารอแตะ · ยังไม่ได้วัดบนเครือข่ายจริง
- พลิกถึงฉลอง 1.0 วิ · reduced motion พลิกถึงจบ 0.2 วิ ไม่มีประกาย
- รีเฟรช และย้อนกลับแล้วเดินหน้า: เห็นผลเลย ไม่มีไพ่คว่ำ · console ไม่มี error
- ส่งอีกครั้ง: กล่องอยู่ในจอ (top 16, bottom 143) ปุ่ม `aria-busy`
- รูปบนการ์ดจริง: ENTP ปลายศอกโดนโค้งตัดเล็กน้อย · ISTP ปลายเฟือง · ESTP ปลายผม · ENFP ไม่โดน · ESFP ปลายนิ้วถุงมืออยู่ในกรอบ (ชิดขอบ) · ไม่มีรูปไหนเสียหน้าหรือมือ
- screenshot: `.scratch/fe-epic-1/screenshots/F1-3-*.png`
