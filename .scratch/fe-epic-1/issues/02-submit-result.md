# 📜 F1-2 · ส่งคำตอบ → หน้าผลลัพธ์แบบเรียบ

พึ่ง: F1-1 · โมเดล: Sonnet

## 🎯 ผลลัพธ์
Guest กดส่งแล้วเห็นผลของตัวเองครบ รีเฟรชแล้วยังดูได้

## ✅ AC
- **AC6 ส่งสำเร็จ:** Given ตอบครบ · When กดส่ง · Then เก็บ guest token คู่กับ `resultId` ใน localStorage แล้วไปหน้าผล
- **AC7 กดรัว:** Given กำลังส่ง · Then ปุ่มกดซ้ำไม่ได้ และมี request เดียว
- **AC8 ส่งพลาด:** Then เห็น error · คำตอบไม่หาย · ส่งอีกครั้งได้
- **AC9 ผลครบ:** Then เห็นบ้าน · type · รูป · tagline + เนื้อหา · % 4 แกน · golden pair · เข้ากันดี · ต้องระวัง · ข้อความ "ตามความนิยมในชุมชน MBTI" · ไม่มีรูปให้แสดงรูปสำรอง
- **AC10 รีเฟรช:** Then ยังเห็นผลเดิม · token ส่งทาง header `X-Guest-Token` ไม่อยู่ใน URL
- **AC11 ดูไม่ได้:** Given token ผิด/ไม่มี หรือไม่มีผลนี้ · Then "ไม่พบผลนี้" + ปุ่มไปทำแบบทดสอบ · Given server ล่ม · Then มีปุ่มลองใหม่
- **AC20 ล้างคำตอบร่าง:** Given ส่งสำเร็จ · Then ล้างคำตอบร่าง · Given ส่งพลาด · Then ไม่ล้าง

## 📌 ข้อกำหนด
- ดึงผลจาก `GET /api/results/{resultId}` ไม่ใช้ response ของ submit เป็นหน้าผล
- `guestToken` ใน schema เป็น optional (คน login แล้วจะไม่ได้ token ใช้ใน Epic 2)
- ข้อความความเข้ากันห้ามอ้างว่าเป็นผลวิจัยหรือ official
- เติมตำแหน่งความเข้ากันและ % ใน `DESIGN.md`

## 🧹 ต้องทำด้วย
- เพิ่ม script `verify` ใน `client/package.json` = `bun run test` + `bun run typecheck` หยุดทันทีที่ขั้นใดล้ม (ผู้ใช้ตัดสินแล้ว ดู `decisions.md` หัวข้อ 🔴) · แล้วอัปเดตหัวข้อ client ใน `.claude/CLAUDE.md` ให้ระบุคำสั่งนี้

## 🔍 เช็กกับโค้ดก่อนลงมือ
- path และ body จริงของ submit
- หน้าตา response ของผล (รวม % แต่ละแกน) และรหัส error
- path รูปตัวละครที่ API ส่งมาตอนนี้

## 🧪 พิสูจน์
test ของ logic (แปลง response · เก็บ token · ล้างร่าง · สถานะ error) · `verify` ผ่าน · ยิงจริงกับ server ในเครื่อง · screenshot หลายขนาดจอ
