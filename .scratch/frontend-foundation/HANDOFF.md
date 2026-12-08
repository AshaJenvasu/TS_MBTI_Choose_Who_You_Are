# HANDOFF — frontend-foundation

## Session 2026-12-08 (ปิด FE-0 + เก็บงานก่อน commit)

- ticket: FE-0 Frontend Foundation — วางฐาน `client/` (vinext → dev proxy `/api` → Hono) และเก็บงานก่อน commit
- สถานะ: เสร็จ รอ commit · `client/` เป็นไฟล์ใหม่ทั้งโฟลเดอร์ (untracked) · `server/` ไม่ถูกแตะ · ไม่ได้ commit
  - `client`: เทส 15/15, `tsc --noEmit`, `bun run build` + `start` (GET / 200), `bun run proxy:verify` ผ่านครบ 4 ข้อ (ไม่มี API จริง = ข้ามข้อ 4, exit 2) · `deploy` ไม่ได้รัน · ไม่ได้รัน `server` verify เพราะไม่ได้แก้ server
- ตัดสินใจใหม่:
  - ยอมรับ prerelease 3 ตัว pin ตรงตัว: `vinext 1.4.7`, `@cloudflare/vite-plugin 2.0.0-rc.9`, `cf 1.0.0-rc.7` · เหตุผล จุดทบทวน และเงื่อนไขหยุดอยู่ใน ADR-002 (2026-12-08)
  - pin ตรงตัวด้วย: `@vinext/cloudflare 1.5.0`, `react-server-dom-webpack 19.3.1` (เท่ากับ `react`) · `vite 8.4.1`, `@vitejs/plugin-react 6.3.1`, `@vitejs/plugin-rsc 0.5.41` ตรงตัวอยู่แล้ว
  - สคริปต์พิสูจน์ proxy อยู่ใน repo: `client/scripts/dev/verify-proxy.ts` (`bun run proxy:verify`)
  - `client/.gitignore` เพิ่ม `tsconfig.tsbuildinfo` และ `.wrangler/` · `client/README.md` เปลี่ยน `pnpm` เป็น `bun`
  - (จาก 2026-12-07) dev proxy ใช้ `rewrites` ใน `client/next.config.ts` ปลายทางสลับด้วย `API_PROXY_TARGET` · ลบ `app/api/hello/route.ts` ที่ scaffold สร้าง
- รายละเอียดผลตรวจ `cf` (2026-12-08):
  - maintainer บน npm `wrangler-publisher` (ชุดเดียวกับ `wrangler`), author `Cloudflare, Inc.`, repo `https://github.com/cloudflare/cf` (องค์กร `cloudflare`)
  - SLSA provenance ของ rc.7 ชี้ repo เดียวกัน อ่านจาก metadata ของ npm ไม่ได้ verify ลายเซ็นเอง
  - dependencies มี prerelease ต่อ: `miniflare 5.20261127.1-beta`, `@cloudflare/config 1.0.0-rc.5`, `@cloudflare/build-output-utils 1.0.0-rc.6`
  - ใช้ที่ `client/cloudflare.config.ts` (`cf/config`) และคำสั่ง `deploy`
- หนี้หรือความเสี่ยง:
  - **`strictPort` ต้องทำก่อนทำ login:** ตอนนี้ถ้า `5173` ถูกใช้อยู่ dev ย้ายไป `5174` น่าจะกระทบ OAuth (วิเคราะห์ ยังไม่ได้ทดสอบ)
  - **image-optimization และตัวเลือก scaffold อื่น ตัดสินพร้อมเรื่องรูปตัวละคร:** ตอนนี้ `--cdn-cache=none --data-cache=none --image-optimization=none --no-prerender --no-warm-cache` (ผมเลือกเอง คือการไม่มี option/binding ใน `vite.config.ts`, `cloudflare.config.ts`)
  - **`cf` rc.7 → rc.9 ลองที่ D-1** คู่กับ plugin rc.9
  - ยังไม่ได้ทำ proxy ฝั่ง production บน Workers (ADR-007 §4) · `BETTER_AUTH_URL` / redirect URI ให้ชี้ origin ของหน้าบ้านยังไม่ได้ทำ
  - SD-1: `X-Forwarded-For` / `X-Real-IP` ที่ client ส่งมาถึง API ตามค่าเดิม ต้องไม่เชื่อค่าเหล่านี้
  - dev server ตอบ `Access-Control-Allow-Origin` เองให้ Origin ที่เป็น localhost (และตอบ preflight เอง) และตอบ 403 ให้ Origin ต่างโดเมนก่อนถึง proxy (สังเกต 2026-12-07) เป็นพฤติกรรม dev server ไม่ใช่ API
  - `db:up` / `db:setup` ไม่ได้รัน (2026-12-07 Docker Desktop ไม่ทำงาน) `/api/questions` ไม่ใช้ DB
  - `client/README.md` และหัวข้อ client/ ใน `.claude/CLAUDE.md` ยังไม่พูดถึง `proxy:verify` (README ไม่มี `test` / `typecheck` ด้วย)
  - หนี้เดิมนอก ticket: 8-1, 2-1, 7-1, 3-2, เงื่อนไข D-1 ใน ADR-002
- งานเสี่ยง: ใช่ (เรื่อง config/env — เวอร์ชัน dependency, dev proxy) · ดูตามรายการในกฎเขียนแผน
- ทำต่อ: ผู้ใช้รีวิวและ commit · Epic ④ Frontend (ธีมตาม DESIGN.md)
