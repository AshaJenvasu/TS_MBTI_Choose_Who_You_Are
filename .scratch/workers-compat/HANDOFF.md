# HANDOFF — workers-compat

## Session 2026-12-04

- ticket: บันทึกการตัดสินใจเรื่อง driver ของ production (code review 8-1) ลงเอกสาร
- สถานะ: เสร็จ รอ commit (แก้เฉพาะเอกสาร ไม่ได้รันเทสหรือ deploy)
- ตัดสินใจใหม่: production ใช้ Hyperdrive + `pg` เพราะ neon-http ทำให้ `db.transaction()` ใน claim พัง รายละเอียดและเงื่อนไข D-1 อยู่ใน `docs/adr/002-tech-stack.md`
- หนี้หรือความเสี่ยง:
  - เงื่อนไข D-1 ใน ADR-002 ยังไม่ได้พิสูจน์ทั้งหมด และยังไม่มี `wrangler.toml` หรือ Workers entry
  - 7-1, 3-2, S-2 (rate limit) ยังไม่ได้แก้ ดู `.scratch/workers-compat/REPORT.md`
  - คู่มือ Better Auth บน Cloudflare ให้ rate limit อ่าน IP จาก `cf-connecting-ip` ผ่าน `advanced.ipAddress.ipAddressHeaders` ใช้ตอนแก้ S-2 (ยังไม่ได้ทดสอบ)
  - การสร้าง `user` และ `account` ตอน sign-in ครั้งแรกไม่ atomic (อ่านจากซอร์สของ library ยังไม่ได้ทดสอบ)
- งานเสี่ยง: ไม่ (เอกสารอย่างเดียว) งาน D-1 ที่ตามมาเป็นงานเสี่ยง (config/env, transaction)
- ทำต่อ: รอผู้ใช้สั่ง
