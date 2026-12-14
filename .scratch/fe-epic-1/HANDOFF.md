# HANDOFF — fe-epic-1

- ticket: F1-1 ตอบคำถาม 24 ข้อ (`issues/01-quiz-screen.md`) · AC 1–5, 18, 19
- สถานะ: เสร็จรอ commit (ยังไม่ commit) · client เทส 80/80 · `tsc` เขียว · `proxy:verify` exit 0 ครบ 4 ข้อ · build จริง `/design` = 404 · แก้ defect โหลดซ้ำเบื้องหลังล้ม (ดูหลักฐานล่างสุด)
- ตัดสินใหม่: ดู `decisions.md` (🔴 1 ข้อ: `shared/ui` button + design-screen · 🟡 10 ข้อ)
- หนี้หรือความเสี่ยง:
  - `cd server && bun run verify` รันได้ครบแค่ check / typecheck / lint:deps · ขั้น test ไม่ได้รัน เพราะ Docker (Postgres) ไม่เปิดในเครื่อง · `git status -- server` ว่าง (ไม่ได้แก้ server)
  - client ไม่มี script `verify` · ผู้ใช้ตัดสินให้เพิ่มใน F1-2 (🔴 decisions.md, จดใน `issues/02-submit-result.md` แล้ว) · ตอนนี้ใช้ `bun run test` + `bun run typecheck` แทน
  - ปุ่ม "ส่งคำตอบ" ที่เปิดแล้วยังไม่ทำอะไร (F1-2 เป็นคนต่อ `onSubmit`)
  - ฟอนต์: build self-host woff2 ให้ (เห็น `_vinext_fonts/...woff2`) · dev ยังโหลดจาก Google CDN
  - รูปแบบ `bg-[color-mix(... var(--color-primary) ...)]` ใน `button.tsx` เป็น arbitrary value ที่อ้าง token ไม่ใช่ hex · `rules.test.ts` ไม่จับ (จับเฉพาะค่าสีตรง)
  - Known gap เดิม: submit ไม่มี idempotency (decisions.md)
  - ยังไม่ได้ลองฟอนต์/การเลื่อนบนมือถือจริง (ใช้ Chrome headless emulate 360px)
  - `/` ตอนนี้ redirect ไป `/quiz` · F1-4 ต้องเปลี่ยนเป็นประตู
- งานเสี่ยง: ใช่ (config ธีม `globals.css` + `layout.tsx` ฟอนต์ + `vitest.config.ts` alias) · อนุมัติแผนแล้วก่อนทำ
- ทำต่อ: F1-2 (รวม script `verify` ของ client) ส่งคำตอบ → ผลแบบเรียบ (ใช้ `onSubmit` ของ `QuizNav`, `answers` จาก `useQuizDraft`, ล้าง draft หลังส่งสำเร็จ — ยังไม่ได้ตัดสิน)

## หลักฐาน
- TDD แดงก่อน (stub ผิดโดยตั้งใจ แดงเพราะ assertion): 42 แดงจาก 82 · ตัวอย่าง
  - `question-order.test.ts` › "never puts two questions of the same axis next to each other" → `positions 0 and 1: expected +0 not to be +0`
  - `question-order.test.ts` › "starts with one item of each axis" → `expected [ 1, 2, 3, 4 ] to deeply equal [ 1, 7, 13, 19 ]`
  - `quiz-progress.test.ts` › "counts the answers that belong to a question" → `expected +0 to be 2`
  - `draft-storage.test.ts` › "drops an id that is not a question now, and keeps the rest" → `expected {} to deeply equal { '1': 3 }`
  - `quiz-screen.test.tsx` ทั้ง 20 → `Unable to find role="radiogroup"` / `Unable to find role="alert"`
  - `button.test.tsx` › "does not submit a form unless asked" → `expected null to be 'button'`
  - `design-screen.test.tsx` ทั้ง 4 → `Unable to find an accessible element with the role "button"`
  - `app/design/page.test.tsx` › "is a 404 in production" → `expected [Function] to throw an error`
  - `rules.test.ts` › "no questions-smoke file is left in the client" → `expected [ …(3) ] to deeply equal []`
- build จริง (`bun run build` + `bun run start`, พอร์ต 4173): `/design` → `HTTP/1.1 404` (body ไม่มี "Design · ปุ่ม") · `/quiz` 200 · `/` 307 → `/quiz`
- dev (`bun run dev`): `/design` 200 · เจอบั๊กที่เทสไม่จับ: `Event handlers cannot be passed to Client Component props` (Button ไม่มี `"use client"` แต่ถูก render จาก server screen) → แก้ + ล็อกด้วย `rules.test.ts`
- Chrome headless (CDP) 360 / 768 / 1280: `scrollWidth == clientWidth` ทุกขนาด รวมข้อที่ยาวสุด (id 2) ที่ 360 · เป้ากดสูง 48px ทุกปุ่ม/ตัวเลือก · ลูกศรคีย์บอร์ดเลือกคำตอบได้ · รีเฟรชแล้วคำตอบอยู่ (`ข้อ 3 จาก 24 | ตอบแล้ว 2/24`) · draft เสีย → ยังมี 5 radios · ตอบครบ → ปุ่มส่งเปิด · API ล่ม → alert + "ลองใหม่" · hover/pressed เปลี่ยนสีจริง ปุ่ม loading ไม่เปลี่ยนตอน hover
- screenshot: `C:\Users\User\AppData\Local\Temp\claude\s\964433586427\scratchpad\shots-prod\` (`quiz-{360,768,1280}-{empty,answered}.png`, `quiz-360-{longest,complete,error}.png`) และ `shots-dev\design-{360,1280}.png`

## แก้ defect: โหลดซ้ำเบื้องหลังล้มแล้วหน้าคำถามถูกแทนด้วยหน้า error
- สาเหตุ: `quiz-screen.tsx` เช็ก `isError` ก่อน `data` · react-query คง `data` เดิมไว้เมื่อ refetch ล้ม แต่ตั้ง `isError` → `QuizSession` ถูก unmount, ข้อที่ดูอยู่หาย, ถ้า localStorage ใช้ไม่ได้ คำตอบ (อยู่แค่ใน state) หายด้วย
- แก้: หน้า error ใช้เฉพาะตอนไม่มี `data` (`!data`) · มี `data` แล้วทำต่อ
- เทสใหม่ 3 ข้อ (`quiz-screen.test.tsx` › "QuizScreen: a reload in the background fails after the questions came"): จำลองด้วย `client.refetchQueries` ตอน fetch ล้ม + เช็กก่อนว่า query เป็น `status=error` และยังมี `data`
- รอบแรกเทสเขียวผิดๆ (assertion รันก่อน react-query แจ้งหน้าจอ ซึ่งแจ้งผ่าน timer) → เติมรอ timer ใน `act` แล้วแดงจริง
- แดงก่อนแก้ (3 จาก 23):
  - "keeps the question on screen and the answers, with no error page" → `AssertionError: expected <div role="alert" …(1)>…(2)</div> to be null`
  - "keeps the answers when localStorage cannot be used (they live only in memory)" → `AssertionError: expected <div role="alert" …(1)>…(2)</div> to be null`
  - "still lets the reader answer after the failed reload" → `TestingLibraryElementError: Unable to find an accessible element with the role "radio"`
- หลังแก้: `bun run test` 80/80 (9 ไฟล์) · `bun run typecheck` ผ่าน
- ไม่ได้ทำ: เปิดเบราว์เซอร์ลองกลับมาที่แท็บจริง (พิสูจน์ด้วยเทสเท่านั้น) · refetch สำเร็จแล้วได้รายการว่าง ยังขึ้นหน้า "ยังไม่มีคำถาม" ตามเดิม
