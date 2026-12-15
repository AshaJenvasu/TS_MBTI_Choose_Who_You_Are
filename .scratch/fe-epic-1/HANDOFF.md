# HANDOFF — fe-epic-1

- ticket: F1-1b หน้าตาแบบ C (ไพ่คัดบ้าน) ของ theme + ปุ่ม + จอทำแบบทดสอบ (ต่อจาก F1-1 · ก่อน F1-2)
- สถานะ: เสร็จรอ commit (ยังไม่ commit) · client เทส 84/84 (9 ไฟล์) · `tsc` เขียว · `git status -- server` ว่าง · ปิด dev server แล้ว
- ตัดสินใหม่: ดู `decisions.md` (🔴 2 ข้อ 15 ธ.ค.: เปลี่ยนเป็นแบบ C + แถวบนจอทำแบบทดสอบ · 🟡 9 ข้อ F1-1b รวมรอบแก้: คอลัมน์ 416px, ลดระยะที่ 360×700, `/design`) · แก้ `DESIGN.md` บรรทัด "บนสุด" ให้ตรงแล้ว
- หนี้หรือความเสี่ยง:
  - ยังไม่มีสคริปต์ `verify` ของ client (ผู้ใช้ตัดสินให้เพิ่มใน F1-2) · ตอนนี้ใช้ `bun run test` + `bun run typecheck`
  - Biome ตั้งค่าที่ `server/` เท่านั้น ไม่ครอบ `client/` (ไม่ได้ lint ไฟล์ client รอบนี้)
  - `cd server && bun run verify` ขั้น test ต้องเปิด Postgres (ไม่ได้รันรอบนี้ ไม่แตะ server)
  - ปุ่ม "ส่งคำตอบ" ที่เปิดแล้วยังไม่ทำอะไร (F1-2 ต่อ `onSubmit`)
  - `--radius-arch: 999px 999px 16px 16px` ตามที่ DESIGN.md เขียน: CSS ย่อทุกมุมเท่ากัน มุมล่างเหลือประมาณ 3px (ตรงกับ mockup)
  - ยังไม่มี `--color-house` / `[data-house]` และ Trirong 900 (F1-3)
  - ยังไม่ได้ลองฟอนต์/การเลื่อนบนมือถือจริง (ใช้ Chrome headless 360/768) · dev ยังโหลดฟอนต์จาก Google CDN
  - contrast ของปุ่มปิดใช้งาน (muted บน base-300) ตามที่ DESIGN.md กำหนด ยังไม่ได้วัด
  - `/` ยัง redirect ไป `/quiz` · F1-4 เปลี่ยนเป็นประตู
  - Known gap เดิม: submit ไม่มี idempotency (decisions.md)
- งานเสี่ยง: ใช่ (config ธีม `globals.css` + ฟอนต์ใน `layout.tsx`) · อนุมัติแผนแล้วก่อนทำ
- ทำต่อ: F1-2 ส่งคำตอบ → ผลแบบเรียบ (ใช้ `onSubmit` ของ `QuizNav`, `answers` จาก `useQuizDraft`, ล้าง draft หลังส่งสำเร็จ, script `verify` ของ client)

## หลักฐาน F1-1b
- TDD แดงก่อน (6 จาก 84 แดง เพราะ assertion):
  - "shows which card is on screen, and follows next" → `Unable to find an element with the text: ไพ่ใบที่ 1`
  - "has no 'ข้อ N จาก 24' ..." → `expected 'แบบทดสอบข้อ 1 จาก 24ตอบแล้ว 0/24คำถาม…' not to match /ข้อ \d+ จาก/`
  - "keeps the page heading for screen readers..." → `expected 'mb-6 font-heading text-h1 font-bold' to match /\bsr-only\b/`
  - "puts a decorative star above the question..." → `expected undefined to be 'true'`
  - "marks the chosen answer with ✦ ..." → `expected [ false, false, false, false, false ] to deeply equal [ false, false, false, true, false ]`
  - "keeps the answers when localStorage cannot be used" → `Unable to find an element with the text: ไพ่ใบที่ 2`
- หลังแก้: `bun run test` 84/84 · `bun run typecheck` ผ่าน
- จอจริง (Chrome headless, dev server + stub API ข้อความคำถามจริง; ภาพอยู่ `C:\Users\User\AppData\Local\Temp\claude\s\159148799684\scratchpad\shots-c\`): `{360,768}-{loading,error,first,longest,selected,focus-unselected,focus-selected,focus-moved,focus-button}.png`
  - คำถามที่ยาวสุด (id 2, 80 ตัวอักษร) 3 บรรทัดที่ 360 · `scrollWidth == clientWidth` ทั้ง 360 และ 768 (ก่อนและหลังโฟกัส)
  - ตัวเลือกสูง 49px ทุกแถว ก่อนและหลังเลือก (ไม่ขยับ) · ปุ่ม 48px · การ์ดกว้าง 328px ที่ 360 และ 416px ที่ 768
  - focus-visible เห็นทั้งตัวที่ยังไม่เลือกและตัวที่เลือกแล้ว (วงทองนอกวงงาช้าง) · โหลดฟอนต์ Trirong 700 + Plex 400/600
- ไม่ได้ทำ: production build รอบนี้ · ลองบนมือถือจริง

## รอบแก้ F1-1b (ก่อน commit)
- ที่ 360×700 เห็นครบโดยไม่เลื่อน: ปุ่มก่อนหน้า/ถัดไปล่างสุดที่ y=655 (< 700) · `scrollY=0` · คำถามยาวสุด (id 2) 3 บรรทัด · ตัวเลือก 48px ทุกแถว · ไม่ลดตัวหนังสือ
- ที่ 768: แถบ/การ์ด(รวมวงทอง)/ตัวเลือก/ปุ่ม = x 176–592 (416px) จัดกลาง · ข้อความบรรทัดแรกห่างขอบโค้งชัดเจน (ดูภาพ `768-longest.png`)
- `bun run test` 84/84 · `tsc` ผ่าน · `git status -- server` ว่าง · ภาพใหม่ `...\scratchpad\shots-c\{360,768}-*.png` (360 ใช้ viewport 360×700)
- DESIGN.md แก้ข้อ max-width + เพิ่มกฎหน้าทำแบบทดสอบ · `.claude/CLAUDE.md` หัว CURRENT FEATURE เป็นแบบ C
- ไม่ได้ทำ: เทสอัตโนมัติของขนาด/เลย์เอาต์ (jsdom วัดไม่ได้) → กฎ 360×700 และความกว้างเท่ากันยังเป็นข้อความ + ภาพเท่านั้น
