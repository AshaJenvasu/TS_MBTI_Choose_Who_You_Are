# HANDOFF — FE-1 (โครงโฟลเดอร์ client/)

## ข้อมูลดิบ (2026-12-08)

### ต้นไม้ `client/` หลังย้าย (ไฟล์ที่ git เห็น)
```text
client/
├── app/        globals.css  layout.tsx  page.tsx
├── features/assessment/
│   ├── api/          questions.ts  questions.test.ts
│   ├── components/   questions-smoke.tsx  questions-smoke.test.tsx  questions-smoke-screen.tsx
│   └── schemas/      list-questions.schema.ts
├── shared/providers/ providers.tsx
├── scripts/dev/      proxy-stub.ts  verify-proxy.ts
└── .gitignore README.md bun.lock cloudflare.config.ts next.config.ts package.json
    postcss.config.mjs tsconfig.json vite.config.ts vitest.config.ts
```
top-level ที่ถูก ignore (สร้างโดยเครื่องมือ): `.cloudflare/ .next/ .vinext/ .wrangler/ dist/ node_modules/ next-env.d.ts tsconfig.tsbuildinfo`

### ก่อน / หลังย้าย
| | ก่อน (B) | หลัง (A) |
| --- | --- | --- |
| ไฟล์เทส | 2 | 2 |
| เทสผ่าน | 15 | 15 |
| `tsc --noEmit` | exit 0 | exit 0 |
| CSS `UDyl7b86.css` | 38028 bytes | 38028 bytes, `cmp` ตรงกัน (sha256 `2efe88ae…`) |
| HTML หน้า `/` | 10319 bytes | 10319 bytes, normalize แล้ว diff ว่าง (70 บรรทัด) |

วิธีเทียบ HTML: `bun run build` แล้ว `curl` จาก `bun run start` · ก่อนเทียบแทนค่า ชื่อไฟล์ asset, UUID และ id ของ client reference แล้วแตกเป็นบรรทัด · ตรวจวิธีด้วยการ build ซ้ำโดยไม่แก้อะไร: ต่างกันแค่ UUID และ normalize แล้วตรงกัน

### grep path เก่า
ทั้ง repo (tracked + untracked): ไม่พบ · positive control กับ `HEAD` ก่อนย้าย: พบ 4 บรรทัด

### proxy:verify หลังย้าย
- พอร์ต `5173`, `8787`, `8799` ว่างก่อนรัน
- พิสูจน์แดง (API ปลอมที่ `127.0.0.1:8787` ตอบ 3 ข้อ): ข้อ 1–3 PASS · `FAIL  4 ... {"status":200,"identical":true,"questions":3}` · exit 1
- ปิด API ปลอมแล้ว `8787` ว่าง
- A5 (API จริง): ผ่านครบ 4 ข้อ `{"status":200,"identical":true,"questions":24}` · exit 0
- ปิด API จริงแล้ว ทุกพอร์ตว่าง
- ก่อนหน้านี้รันได้ exit 1 หนึ่งครั้งเพราะมี dev server อื่นของโปรเจกต์เปิดอยู่ที่ `5173` (ผู้ใช้ปิดแล้ว)

### ข้อ 7: อ้างจากโค้ด `scripts/dev/verify-proxy.ts`
- ข้อ 1–3 ใช้ stub ที่ `STUB_URL` = `127.0.0.1:8799` (บรรทัด 14, 76)
- ข้อ 4 ยิง `API_URL` = `127.0.0.1:8787` ตรง (บรรทัด 15, 116) แล้วเปิด dev ด้วย `startDev(API_URL)` (บรรทัด 125)
- script ทับ `API_PROXY_TARGET` ด้วยค่า `target` (บรรทัด 39, 60) ซึ่งในข้อ 4 คือ `8787` ดังนั้น API ปลอมที่ `8787` ถูกยิงทั้งทางตรงและผ่าน proxy
- เกณฑ์ผ่านคือ status 200, body ตรงกัน, และ `count === 24` (บรรทัด 137) · ผลรันจริงอยู่ด้านบน

### git
- ย้ายด้วย `git mv` 5 ไฟล์ (`git status` ขึ้น `R` / `RM`) · ไฟล์ใหม่ 2 ไฟล์ยัง untracked
- `git status --porcelain -- server` ว่าง · ไม่ได้ commit

## รายงานปิด session

- ticket: FE-1 วางโครงโฟลเดอร์ `client/` (Screaming Architecture + Package by Feature)
- สถานะ: เสร็จ รอผู้ใช้ตรวจและ commit · A1–A5 และข้อพิสูจน์แดงผ่าน · `server/` ไม่ถูกแก้ · ก่อน commit ต้อง `git add` ไฟล์ที่ยังไม่ stage ด้วย (rename ถูก stage แล้วจาก `git mv`)
- ตัดสินใจใหม่:
  - `app/` บาง · `features/<context>/` · `shared/` · มี context เดียวที่มีของจริงคือ `assessment`
  - Zod schema อยู่ `features/<context>/schemas/`
  - `scripts/` เป็นข้อยกเว้น: เครื่องมือ dev ไม่ใช่โค้ดแอป ไม่ถูก import จากโค้ดแอป
  - กฎ page / screen / component อื่น เพิ่มใน `.claude/CLAUDE.md` หัวข้อ client/
- หนี้หรือความเสี่ยง:
  - `strictPort` ต้องทำก่อนทำ login (พอร์ตย้ายเป็น `5174` ได้ น่าจะกระทบ OAuth, ยังไม่ได้ทดสอบ)
  - image-optimization และตัวเลือก scaffold อื่น ตัดสินพร้อมเรื่องรูปตัวละคร
  - `cf` rc.7 → rc.9 ลองที่ D-1 คู่กับ plugin rc.9
  - proxy ฝั่ง production บน Workers และ `BETTER_AUTH_URL` / redirect URI ยังไม่ทำ
  - SD-1: `X-Forwarded-For` / `X-Real-IP` ที่ client ส่งมาถึง API ตามค่าเดิม ห้ามเชื่อ
  - dev server ตอบ CORS เองให้ Origin ที่เป็น localhost และ 403 ให้ Origin ต่างโดเมน (พฤติกรรม dev server)
  - `db:up` / `db:setup` ไม่ได้รัน
  - `client/README.md` ไม่มี `test`, `typecheck`, `proxy:verify`
  - ใหม่: ฝั่ง client ไม่มี lint ที่บังคับขอบเขตระหว่าง context
  - ใหม่: **โค้ด smoke ยังไม่ตรงกฎใหม่:** `questions-smoke.tsx` ดึง API และมี loading/error/empty เอง ส่วน `questions-smoke-screen.tsx` ประกอบหน้าอย่างเดียว (ยังไม่แก้ เพราะ FE-1 ห้ามแก้ logic)
  - ใหม่: `proxy:verify` ตอนแดงข้อ 4 พิมพ์แค่ค่าที่ได้ ไม่พิมพ์ว่าคาด 24
  - ADR-004 พูดถึงโครงฝั่ง server เท่านั้น
  - หนี้เดิมนอก ticket: 8-1, 2-1, 7-1, 3-2, เงื่อนไข D-1 ใน ADR-002
  - รายละเอียดผลตรวจ `cf` และ FE-0: `.scratch/frontend-foundation/HANDOFF.md`
- งานเสี่ยง: ไม่ (ย้ายไฟล์ ไม่แตะ login, schema ฐาน, transaction, route/middleware ฝั่ง API, config/env, cache/seed)
- ทำต่อ: ผู้ใช้ตรวจและ commit → Epic ④ (ธีมตาม DESIGN.md)
