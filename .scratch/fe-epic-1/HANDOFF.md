# HANDOFF — fe-epic-1

- ticket: F1-1c ตอบแล้วไปข้อถัดไปเอง (auto-advance) ในหน้าตอบ
- สถานะ: เสร็จรอ commit (ยังไม่ commit) · `cd client && bun run verify` เขียว 219 เทส 18 ไฟล์ · ลองใน Chrome headless 360×700 กับ stub API (ไม่แตะ DB) ทั้ง reduced motion และเปิด animation ผ่านหมด · ปิด dev server, stub, Chrome แล้ว
- ตัดสินใจใหม่: ดู `decisions.md` หัวข้อ F1-1c
- หนี้หรือความเสี่ยง:
  - F1-1c: "ลูกศรไม่พาไป" และ "Space บนค่าที่เลือกแล้ว" พิสูจน์ของจริงด้วยสคริปต์ครั้งเดียว (ไม่อยู่ใน repo) · เทส jsdom จำลอง event ของเบราว์เซอร์ · ล็อกจริงใน F1-5
  - F1-1c: ยังไม่ได้ลอง Firefox/Safari, screen reader จริง และมือถือจริง (touch เป็นการจำลองของ Chrome)
  - เช็กลิสต์ว้าว: ยังไม่มีปุ่มแชร์ (Epic 4) · ยังไม่ได้ให้เพื่อน 3 คนลอง
  - ยังไม่ได้ลองบนมือถือจริงหรือเครื่องสเปกต่ำ (อนิเมชัน 3D, `dvh`, ฟอนต์)
  - Windows เครื่องนี้ปิด animation effects · จะดูพิธีเต็มในเบราว์เซอร์ต้องเปิดที่ Settings > Accessibility > Visual effects หรือ DevTools > Rendering > prefers-reduced-motion: no-preference
  - "ภาพ/จังหวะ" (ประกายไม่บังข้อความ, หลังไพ่พอดีจอ, เส้นระเบิดแสง, 6 วิ) ไม่มีเทสอัตโนมัติ
  - แตะข้ามแล้วสีพื้นยังไล่สีต่อไม่เกินราว 1 วิ
  - DB dev ในเครื่องมีผลทดสอบเพิ่มจากการลองจริง
  - DB ที่มีอยู่แล้ว (รวม production ในอนาคต) ต้องรัน `bun run db:seed` เอง · deploy client (มีไฟล์รูป) ก่อนหรือพร้อมกับ seed
  - ทุก request รูปผ่าน Worker ก่อน (`runWorkerFirst: "/*"`) และ header เป็น `max-age=0, must-revalidate`
  - 12 รูปถูกขยาย 1.08 เท่า นุ่มกว่าต้นฉบับเล็กน้อย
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

## หลักฐาน F1-1c (เครื่อง dev, Chrome headless 360×700)
- เทสแดงก่อน 10 ข้อ เช่น เลือกแล้วไปต่อ `expected null to be truthy` · โฟกัส `expected 'ฉากที่ 1' not to be 'ฉากที่ 1'` · แดงเพิ่มหลังลองจริง: Space หลังลูกศร `expected null to be truthy`
- เทสการ์ด (เขียวก่อนมีโค้ด) พิสูจน์ด้วย `/* MUTATION */` แล้วแก้คืน: ลูกศร · ข้อ 36 · ย้อนระหว่างรอ · บันทึกก่อนเลื่อน · โฟกัสที่ปุ่ม
- เบราว์เซอร์จริง (คลิก · touch · ลูกศร · Space · Enter · รีเฟรช): ผ่านหมดทั้ง 2 โหมด · animation `quiz-enter` 200ms เฉพาะโหมดเปิด animation · ไม่เลื่อนแนวนอน · ไม่มี page error
- ปิดข้อสงสัยก่อน commit: ปิด cleanup ชั่วคราว → แดง 4 ข้อ (`expected null to be truthy`) · ฝัง `/36` → แดง `expected [ 'ไพ่ใบที่ 2 · ตอบแล้ว 0/36', …(1) ] to include 'ไพ่ใบที่ 2 · ตอบแล้ว 0/5'` · ลูกศรระหว่างรอ และกดข้อถัดไประหว่างรอ ผ่านใน Chrome จริง (โหมดเปิด animation)
- screenshot: `.scratch/fe-epic-1/screenshots/F1-1c-*.png`
