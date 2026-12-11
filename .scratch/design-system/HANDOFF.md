# HANDOFF — design-system

- ticket: DESIGN.md ของ Epic ④ Frontend (งานเอกสาร ไม่มีโค้ด)
- สถานะ: เสร็จรอ commit
  - ตรวจ contrast สีบ้านซ้ำแล้ว ตรงกับตารางทั้ง 16 ช่อง ทุกคู่ ≥ 4.5:1 (ต่ำสุด 5.42, Wolfward บน flood)
  - ตรวจ path, ชื่อบ้าน, type, endpoint, ฟอนต์ และ daisyUI กับของจริงแล้ว จุดที่ขัดกับโค้ด 1 ข้อ (ตัวพิมพ์ของ `data-house`) แก้ใน `DESIGN.md` แล้ว
  - แก้บรรทัด CURRENT FEATURE ใน `.claude/CLAUDE.md`
- ตัดสินใจใหม่:
  - ทิศทาง B "โถงเทียน" แทนฉบับครีมพาร์ชเมนต์ · ผู้ใช้เลือก 2026-12-11
  - `data-house` ใช้ชื่อบ้านจาก API ตรงๆ · ไม่มีขั้นแปลงให้ลืม
  - commit `docs/moodboard.png` เป็นหลักฐานการเลือก A/B/C · สีในรูปเป็นสีร่าง ค่าจริงยึด `DESIGN.md`
  - รายละเอียดและข้อที่ AI ตัดสินเองอยู่ใน `decisions.md`
- หนี้หรือความเสี่ยง:
  - ยังไม่ได้ตรวจ: ตัวเลข ΔE ใน `decisions.md`
  - Known Gaps ใน `DESIGN.md` รวมข้อ "ต้องเช็กกับโค้ด" 3 เรื่อง (โหลด Google Fonts ใน vinext · ประกาศ theme ใน daisyUI 5 · "ส่งอีกครั้ง" อาจได้ผลซ้ำใน history)
  - หนี้ก่อน deploy เดิม: 8-1, 2-1, 7-1/SD-1, 3-2, D-1 (ดู `.scratch/code-review/HANDOFF.md`)
- งานเสี่ยง: ไม่
- ทำต่อ: ผู้ใช้ commit → Epic ④ Frontend
