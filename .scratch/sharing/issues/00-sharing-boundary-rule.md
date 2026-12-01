# Ticket S0 — Sharing boundary rule (dependency-cruiser + canary)

**Epic:** 4 — Sharing & Compare
**Feature:** S — Sharing (guardrail)
**Bounded Context:** Sharing (🟡 Supporting) ↔ Assessment (🔴 Core) — กฎ import ตาม Context Map (ADR-001)
**น้ำหนัก:** 🟡 Supporting
**Depends on:** ไม่พึ่งใบไหน
**Blocks:** S1 (ให้รั้วมีก่อนเริ่มเขียนโค้ดของ Sharing)
**ที่มา:** แยกออกจาก AC7 เดิมของ S1

## User Story
**As a** นักพัฒนาที่จะเขียน Sharing (S1-S3)
**I want** ให้ `bun run lint:deps` ล้มทันทีเมื่อไฟล์ใน `src/sharing/` import ส่วนในของ Assessment
**So that** Sharing อ่านข้อมูลของ Assessment ได้ทาง `src/assessment/public/` ทางเดียว และนิยามเจ้าของผลกับฟิลด์ที่ส่งออกมีที่เดียว

## ข้อตัดสินใจที่ล็อกแล้ว
- ทุกไฟล์ใน `src/sharing/` รวม `acl/` import จาก `src/assessment/` ได้เฉพาะ `src/assessment/public/`
- ตัด `pathNot: "^src/sharing/acl/"` ออกจากกฎ (`server/.dependency-cruiser.cjs:27` เดิม)
- เปลี่ยนชื่อกฎ `sharing-to-assessment-only-via-acl` เป็น `sharing-to-assessment-only-via-public`
- แก้คอมเมนต์ใน `.dependency-cruiser.cjs` (บรรทัด 8 และ 23-25 เดิม) ให้ตรงกับพฤติกรรมใหม่
- ปรับ `server/src/dependency-rules.test.ts` ดังนี้:
  - `RuleName` และ `RULES` ใช้ชื่อใหม่
  - control เดิม `"sharing/acl -> assessment"` ย้ายไปเป็นกรณี (ข) ที่ต้องถูกจับ

## Acceptance Criteria
- **AC1 กฎใหม่**
  - Given `server/.dependency-cruiser.cjs` ที่ปรับแล้ว
  - When ไฟล์ใดๆ ใน `src/sharing/` (รวม `acl/`) import `src/assessment/` ที่ไม่ใช่ `public/`
  - Then `bun run lint:deps` รายงานกฎ `sharing-to-assessment-only-via-public` (severity error) และ exit ไม่เป็น 0
- **AC2 canary (ก)**
  - Given fixture `sharing/acl` → `assessment/public/`
  - Then ไม่ถูกรายงาน
- **AC3 canary (ข)**
  - Given fixture `sharing/acl` → `assessment/services/`
  - Then ถูกรายงานเป็น `sharing-to-assessment-only-via-public` เท่านั้น
- **AC4 canary (ค)**
  - Given fixture `sharing/controllers` → `assessment/` ส่วนใน
  - Then ถูกรายงานเป็น `sharing-to-assessment-only-via-public` เท่านั้น
- **AC5 ครอบทุกรูปแบบการ import**
  - Given ไฟล์ใน `src/sharing/` ที่ import `assessment/` ส่วนใน ด้วยทุกรูปแบบใน `FORMS` ของ `dependency-rules.test.ts`:
    - value, `import type`, inline type
    - export named, export star, export type
    - dynamic import
    - ไฟล์เทส
  - Then ทุกรูปแบบถูกรายงานเป็นกฎใหม่
- **AC6 พิสูจน์ด้วย mutation**
  - ใส่ข้อยกเว้น `acl/` กลับชั่วคราว แล้ว (ข) ต้องแดง
  - ทำให้กฎห้าม `public/` ด้วยชั่วคราว แล้ว (ก) ต้องแดง
  - ย้อนกลับครบ และพิสูจน์ด้วย `git diff` / sha256

## OWASP
| ข้อ | ความเกี่ยวข้อง |
|---|---|
| API1 BOLA | ไม่เกี่ยวกับ endpoint ตรงๆ เป็น guardrail ทางสถาปัตยกรรม: Sharing ต้องใช้นิยามเจ้าของผลใน `public/` (ห่อ `isOwner`) ไม่ทำเอง |
| API3 | ไม่เกี่ยวกับ endpoint ตรงๆ เป็น guardrail: Sharing ได้ข้อมูลเฉพาะที่ `public/` ส่งออก ไม่หยิบ row เต็มจาก repository ของ Assessment |

## แผนเทส RED (เขียนแล้วในรอบ S1 RED)
- `dependency rules — every import form is caught, per rule`: `sharing-to-assessment-only-via-public × <form>` (8 รูปแบบ)
- `sharing/acl -> assessment/services → reported as sharing-to-assessment-only-via-public only` (ข)
- `sharing/controllers -> assessment internals → reported as sharing-to-assessment-only-via-public only` (ค)
- `dependency rules — allowed paths are never reported`: `sharing/acl -> assessment/public → no violation` (ก)

## ไฟล์ของ S0
- `server/.dependency-cruiser.cjs`
- `server/src/dependency-rules.test.ts`
- `.scratch/sharing/issues/00-sharing-boundary-rule.md`

## นอกขอบเขต
- โค้ดของ S1 ทุกส่วน (สคีมา, migration, `assessment/public/index.ts`, `sharing/schema/errors.ts`, controller/service/repository, `app.ts`, `test-database.ts`)
- แก้ ADR-001 ที่ยังเรียกความสัมพันธ์นี้ว่า "ACL"
- `server/src/db/generate-erd.ts`: เป็นงานตอนปิด Epic

## เกณฑ์เสร็จ
- canary ใน `dependency-rules.test.ts` เขียวเพราะกฎถูกแก้จริง ไม่ใช่เพราะเทสหลวมลง
- `bun run typecheck`, `bun run lint:deps` และ Biome เขียว
- เทสทั้งหมดเขียว ยกเว้นไฟล์ RED ของ S1:
  - `share-create.test.ts`
  - `sharing/repositories/schema.test.ts`
  - `sharing/schema/errors.test.ts`
  - `assessment/public/public.test.ts`
