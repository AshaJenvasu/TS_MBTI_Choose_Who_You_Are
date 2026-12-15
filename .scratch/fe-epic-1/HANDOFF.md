# HANDOFF — fe-epic-1

- ticket: F1-2 ส่งคำตอบ → หน้าผลลัพธ์แบบเรียบ (`issues/02-submit-result.md`) · AC 6–11, 20 + "ต้องทำด้วย" (script `verify`)
- สถานะ: เสร็จรอ commit (ยังไม่ commit) · `bun run verify` เขียว (150 เทส 15 ไฟล์ + `tsc`) · `git status -- server` ว่าง · ปิด dev server/Chrome/Postgres แล้ว
- ตัดสินใหม่: ดู `decisions.md` (🟡 12 ข้อ F1-2 รวมรอบแก้ token ในหน่วยความจำ + เลื่อนไปหา error: route `/result/[resultId]` · กล่อง error อยู่บนสุด · ล็อกกันกดรัว · ปุ่ม "ไปทำแบบทดสอบ" เป็น Button+router.push · Trirong 900 · ฯลฯ) · แก้ `DESIGN.md` (ตำแหน่ง % + ความเข้ากัน + ข้อความ error ของหน้าผล) · แก้ `.claude/CLAUDE.md` (คำสั่ง `verify`, route หน้าผล, กฎ token/console)
- หนี้หรือความเสี่ยง:
  - Biome ตั้งค่าที่ `server/` เท่านั้น ไม่ครอบ `client/` (ไม่ได้ lint ไฟล์ client)
  - ปุ่ม "ไปทำแบบทดสอบ" เป็น `<button>` ที่ `router.push` ไม่ใช่ลิงก์ (ไม่เพิ่มของใน `shared/ui` ตามสั่ง) · ถ้าเอา `ButtonLink` ต้องถามก่อน
  - รูปตัวละครจริงยังไม่มี (path ใน seed `/placeholder/<type>.png` ไม่มีไฟล์) หน้าผลจึงแสดงรูปสำรองเสมอ
  - หน้าผลยังไม่มีสีบ้าน/แสงเรือง/ปุ่มแชร์ (F1-3 / Epic 4) · ไม่มี `--color-house`
  - ส่งซ้ำหลังเน็ตหลุดอาจได้ผลซ้ำ 2 แถว (Known gap เดิม: submit ไม่มี idempotency · ไม่แก้ backend)
  - เบราว์เซอร์ที่เก็บ token ไม่ได้: ส่งแล้วเห็นผลในรอบนั้น แต่รีเฟรชแล้ว "ไม่พบผลนี้" (ยอมรับ)
  - ผล guest เก่าเก็บ token แยกตาม resultId ใน localStorage ไม่ลบเอง (ตั้งใจ ไว้ claim ใน Epic 2)
  - DB dev ในเครื่องมีผลทดสอบเพิ่ม 2–4 แถวจากการลองจริงครั้งนี้
  - ไม่ได้ทำ production build รอบนี้ · ไม่ได้ลองฟอนต์/เลื่อนบนมือถือจริง (Chrome headless 360×700, 768)
  - `/` ยัง redirect ไป `/quiz` · F1-4 เปลี่ยนเป็นประตู
  - contrast ของปุ่มปิดใช้งานและขนาด/เลย์เอาต์ยังไม่มีเทสอัตโนมัติ (ดู ⚠️ ในรายงาน)
- งานเสี่ยง: ไม่ใช่ตามรายการกฎเขียนแผน (ไม่แตะ login/schema/transaction/config/cache) · route ใหม่ `/result/[resultId]` ไม่ใช่การย้าย route · แตะ `.claude/CLAUDE.md` ตามที่ ticket สั่ง
- ทำต่อ: F1-3 กาชา reveal (ธีมบ้านครอบหน้า + การ์ดผลลัพธ์จัดเต็ม; ใช้ `ResultCard` ที่มีอยู่) · F1-4 ประตู intro · F1-5 e2e

## หลักฐาน F1-2
- TDD แดงก่อน: 47 จาก 134 แดง (stub คืนค่าผิดโดยตั้งใจ แดงเพราะ assertion) · ตัวอย่าง
  - `submit-test.test.ts` › "returns the result id and the guest token…" → `expected '00000000-0000-4000-8000-000000000000' to be '7b1f3c0e-…'`
  - `result.test.ts` › "is 'not-found' for 404 RESULT_NOT_FOUND" → `promise resolved "{}" instead of rejecting`
  - `guest-token-storage.test.ts` › "reads back what was written…" → `expected '' to be 'token-a'`
  - `draft-storage.test.ts` › "removes the saved draft" → `expected "vi.fn()" to be called with arguments: [ 'mbti:quiz-draft:v1' ]`
  - `quiz-submit.test.tsx` (AC6/7/8/20) → `expected "vi.fn()" to be called at least once` · `Unable to find role="alert"`
  - `result-screen.test.tsx` → `Unable to find role="heading"` · `Unable to find an accessible element with the role "status"`
- หลังแก้: `bun run verify` → 139/139 + `tsc` ผ่าน (เพิ่ม 3 เทสใน `rules.test.ts`: console, verify script)
- ยิงจริง (server `bun run dev` พอร์ต 8787 + Postgres docker + client dev 5173 ผ่าน proxy, Chrome headless CDP ตอบ 24 ข้อผ่านหน้าจอ): ส่งสำเร็จ → `/result/<uuid>` (ไม่มี token ใน URL) · คีย์ localStorage `mbti:guest-token:v1:<id>` · draft ถูกล้าง · เห็น ISTP / บ้าน Swiftwing / % 4 แกน / คู่ทอง ESTJ · รีเฟรชแล้วยังเห็น ISTP · ล้าง localStorage → "ไม่พบผลนี้" · จำลอง 500 → "โหลดผลไม่สำเร็จ" · จำลอง 500 ตอนส่ง → error + คำตอบอยู่ (ตอบแล้ว 24/24, draft อยู่) แล้ว "ส่งอีกครั้ง" สำเร็จ · log ของ server/client dev ไม่มีข้อความ token
- screenshot: `C:\Users\User\AppData\Local\Temp\claude\s\159148799684\scratchpad\shots-f12\{360,768}-{result-top,result-full,result-error,result-notfound,submit-error}.png` (360 = viewport 360×700)
- ไม่มี scroll แนวนอนที่หน้าผลทั้ง 360 และ 768

## รอบแก้ F1-2 (ก่อน commit)
- ข้อ 1 (token): เทสแดงก่อน 6 ข้อ (3 หน้าจอ `submit-without-storage.test.tsx` — หน้าผลขึ้น "ไม่พบผลนี้" จริง · 3 หน่วย `guest-token-storage.test.ts` `expected null to be 'token-a'`) → เขียวหลังแก้
- ข้อ 2 (error นอกจอ): เบราว์เซอร์จริง 360×700 เลื่อนลงล่างสุดแล้วกดส่งพลาด · ก่อนแก้ alert top=−195 bottom=−39 (นอกจอ) · หลังแก้ top=16 bottom=172 ปุ่ม "ส่งอีกครั้ง" อยู่ในจอ (ทั้ง 700 และ 560 สูง) · เทสแดงก่อน 2 ข้อ (`scrollIntoView` ถูกเรียก 0 ครั้ง)
- ภาพ: `...\scratchpad\shots-fix2\{before,after,after-short}-{1-before-press,2-after-fail}.png`
- ไม่ได้ลองข้อ 1 ในเบราว์เซอร์จริงที่ปิด localStorage (พิสูจน์ด้วยเทส jsdom เท่านั้น)
