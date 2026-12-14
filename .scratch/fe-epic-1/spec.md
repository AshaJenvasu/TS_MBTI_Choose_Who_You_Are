# 🎰 FE Epic 1 · ทำแบบทดสอบ → เผยผล

🟢 Must · Context: Assessment (`client/features/assessment/`) · น้ำหนัก: 🟡 Supporting

## 📖 User Story
**As a** คนที่ยังไม่ได้ login
**I want** ตอบคำถาม 24 ข้อ แล้วเปิดผลแบบพิธีเลือกบ้าน
**So that** ได้รู้ว่าตัวเองเป็น type ไหน อยู่บ้านไหน และเข้ากับใคร

## 🧭 Flow
Guest → `SubmitAnswers` → `AnswersSubmitted` → `ResultMatched` → `NewResultRecorded` → `ResultViewed`

## 🎫 Ticket และ AC ที่รับผิดชอบ (เนื้อ AC อยู่ในไฟล์ ticket)

| Ticket | ไฟล์ | AC | พึ่ง |
| --- | --- | --- | --- |
| F1-1 ตอบคำถาม | `issues/01-quiz-screen.md` | 1–5, 18, 19 | ไม่มี |
| F1-2 ส่งคำตอบ → ผลแบบเรียบ | `issues/02-submit-result.md` | 6–11, 20 | F1-1 |
| F1-3 กาชา reveal | `issues/03-gacha-reveal.md` | 12–15 | F1-2 |
| F1-4 ประตู intro | `issues/04-intro-door.md` | 16, 17 | F1-1 |
| F1-5 e2e | `issues/05-e2e.md` | เส้นทางหลักของ AC ข้างบน | F1-1 ถึง F1-4 |

## 🚫 นอกขอบเขต Epic นี้
- Login และ claim ผล (Epic 2) · ประวัติ (Epic 3) · แชร์และเทียบ (Epic 4)
- ไม่แก้ backend · ถ้าต้องแปลง response ให้ทำที่ `features/assessment/schemas/`
