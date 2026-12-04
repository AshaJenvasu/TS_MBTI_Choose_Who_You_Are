# HANDOFF — sign-in-atomic

## Session 2026-12-04

- ticket: sign-in ครั้งแรกด้วย Google ต้องสร้าง `user` และ `account` สำเร็จหรือล้มพร้อมกัน
- สถานะ: เสร็จ รอรีวิวและ commit · `bun run verify` เขียว (43 ไฟล์ 693 เทส)
- ตัดสินใจใหม่: เปิด `transaction: true` ที่ `drizzleAdapter` (`server/src/identity/auth.ts`) เพราะค่าเริ่มต้นของ library คือปิด · เทสอยู่ที่ `server/src/identity/auth-first-sign-in-atomic.test.ts`
- หนี้หรือความเสี่ยง:
  - flow อื่นของ Better Auth ที่ใช้ transaction (email sign-up, เปลี่ยนหรือรีเซ็ตรหัสผ่าน, ลบผู้ใช้) จะเป็น transaction จริงด้วย ตอนนี้ไม่ได้ mount จึงไม่มีเทส ถ้าเปิดเพิ่มต้องทดสอบ
  - จากซอร์สของ library: ถ้าโหลด `AsyncLocalStorage` ไม่ได้ `runWithTransaction` จะทำงานต่อโดยไม่มี transaction ให้ตรวจใน smoke test ของ D-1 (ยังไม่ได้ทดสอบ)
  - แถว `user` ค้างที่อาจเกิดก่อนการแก้ ไม่ได้ถูกลบ
  - หนี้จาก `.scratch/workers-compat/HANDOFF.md` ข้อ "สร้าง `user` และ `account` ไม่ atomic" ปิดเมื่อ commit งานนี้ ข้ออื่นในไฟล์นั้นยังค้าง
- งานเสี่ยง: ใช่ (login, transaction)
- ทำต่อ: รอรีวิว
