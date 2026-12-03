# Security review: backend (`server/`)

วันที่ตรวจ: 2026-12-03 · HEAD `2ddcdb1` · รายงานอย่างเดียว ไม่ได้แก้โค้ด
เทียบกับ `.scratch/code-review/REPORT.md` (เรียกว่า "รายงานเดิม")

## สรุป

**ข้อใหม่: Critical 0 · High 0 · Medium 2 · Low 10** (ไม่นับข้อที่ซ้ำกับรายงานเดิม)

| ID | ระดับ | เรื่อง |
|---|---|---|
| S-1 | Medium | คนที่ไม่ login เขียนข้อมูลก้อนใหญ่ลงตาราง `verification` ได้ |
| S-2 | Medium | rate limit ของ auth ใช้ IP จาก header ที่ client กำหนดเอง |
| S-3 | Low | session ไม่มีอายุสูงสุด และเพิกถอน session อื่นไม่ได้ |
| S-4 | Low | บัญชี Google คนละตัวที่อีเมลเดียวกันถูกผูกเข้าผู้ใช้เดิมอัตโนมัติ |
| S-5 | Low | เข้าระบบด้วย Google ID token ตรงๆ ได้ และใช้ token เดิมซ้ำได้ |
| S-6 | Low | env `TEST` หรือ `NODE_ENV=test` ปิดการตรวจ origin และ CSRF |
| S-7 | Low | ปลอมบรรทัด log ได้ผ่าน `callbackURL` |
| S-8 | Low | Google `id_token` เก็บเป็น plaintext และวิธีแก้ของข้อ 3-4 ไม่ครอบคลุม |
| S-9 | Low | แถว session ที่หมดอายุ (มี IP และ user agent) ไม่ถูกลบ |
| S-10 | Low | หน้า `/api/scalar` โหลดสคริปต์จาก CDN โดยไม่ตรึงเวอร์ชัน (dev) |
| S-11 | Low | `/api/auth/error` แสดงข้อความที่คนอื่นกำหนดบน domain ของแอป |
| S-12 | Low | ไม่มี `.gitignore` ที่ root จึงกัน `.env` แค่ใน `server/` |

ควรทำก่อนเปิดสู่สาธารณะ: S-1, S-2 (คู่กับ 7-1 และ 3-2 ของรายงานเดิม)

## วิธีตรวจ

- อ่านโค้ด production ใน `server/src` และค่าเริ่มต้นของ `better-auth@1.7.28` จากซอร์สที่ติดตั้ง
- ทดลองด้วยสคริปต์ใน scratchpad ยิง `createApp` ในกระบวนการเดียวกัน กับฐาน `mbti_test` เท่านั้น (สคริปต์ถาม `current_database()` ก่อนทำงาน)
- Google ถูกปลอมในสคริปต์ และบล็อก `fetch` ปลายทางอื่นทั้งหมด (ไม่มีการเรียกที่ถูกบล็อก)
- สคริปต์ลบเฉพาะแถวที่สร้างเอง หลังจบไม่เหลือผู้ใช้ทดลอง ไม่ได้ migrate, seed หรือรันชุดเทส
- ไม่ได้เปิดอ่าน `server/.env`
- คำว่า "ทดลองแล้ว" หมายถึงเห็นผลจากสคริปต์ครั้งเดียว ไม่มีเทสถาวร และเป็นผลกับ Google ปลอม
- ความมั่นใจ: **เห็นจากโค้ด** คือกลไกยืนยันจากโค้ดหรือการทดลอง · **เดา** คือสถานการณ์หรือผลกระทบที่ยังพิสูจน์ไม่ได้

## ข้อใหม่

### S-1 · Medium · ต่อจากข้อ 7-1
**คนที่ไม่ login เขียนข้อมูลก้อนใหญ่ลงตาราง `verification` ได้**
- ที่: `server/src/app.ts:38` (`sign-in/social` อยู่ใน `AUTH_ENDPOINTS`), `server/src/identity/auth.ts` (`createAuth` ไม่จำกัด body ของ endpoint นี้)
- ทดลองแล้ว: ส่ง `additionalData` ก้อนใหญ่โดยไม่มี cookie และ `Origin` 20 ครั้ง ได้ 200 ทุกครั้ง เพิ่ม 20 แถว แถวใหญ่สุด 15,249 ไบต์
- โจมตีจริง: สคริปต์ยิงซ้ำจนโควตาฐานเต็ม แล้ว submit และ login ใช้ไม่ได้ แต่ละ request ใหญ่กว่าแถว `test_result` ในข้อ 7-1 มาก และแอปไม่ได้ใช้ `additionalData`
- การลบ (จากซอร์สของ library): แถวหมดอายุถูกลบเมื่อมีการค้น `verification` เช่นตอน callback เท่านั้น
- แก้: ปฏิเสธ `additionalData` ที่ endpoint นี้ และรวม endpoint นี้ใน rate limit ของ 7-1
- ความมั่นใจ: เห็นจากโค้ด (กลไก) · เดา (จะเต็มโควตาเร็วแค่ไหน)

### S-2 · Medium · ต่อจากข้อ 3-2
**rate limit ของ auth ใช้ IP จาก header ที่ client กำหนดเอง**
- ที่: `server/src/identity/auth.ts:43-76` ไม่ได้ตั้ง `advanced.ipAddress` ค่าเริ่มต้นของ library อ่าน `x-forwarded-for`
- ทดลองแล้ว (`NODE_ENV=production`):
  - `x-forwarded-for` เดิม: ได้ 429 ตั้งแต่ครั้งที่ 4
  - เปลี่ยนค่าทุกครั้ง: ได้ 200 ทั้ง 8 ครั้ง
  - ค่าหลายตัวคั่นด้วย comma หรือไม่มี header: ใช้ถังเดียวร่วมกัน เมื่อถังเต็ม request ที่ไม่มี header ได้ 429 ด้วย
  - `session.ip_address` เก็บค่าที่ client ส่งมาตรงๆ
- โจมตีจริง: ผู้โจมตีหลบ limit ได้โดยเปลี่ยน header ถ้า runtime หรือ proxy ไม่ส่ง IP ที่ library อ่านได้ ผู้โจมตีคนเดียวยิง 3 ครั้งต่อ 10 วินาทีก็กันทุกคนไม่ให้ sign-in
- แก้: ตั้ง `advanced.ipAddress` ให้อ่านเฉพาะ header ที่ platform เป็นคนเขียน หรือกำหนด `trustedProxies`
- ความมั่นใจ: เห็นจากโค้ด (กลไก) · เดา (พฤติกรรมหลัง proxy จริง)

### S-3 · Low
**session ไม่มีอายุสูงสุด และเพิกถอน session อื่นไม่ได้**
- ที่: `server/src/identity/auth.ts:43-76` (ไม่มี `session` config), `server/src/app.ts:37-45` (มีแค่ `sign-out`)
- ทดลองแล้ว: session ที่ตั้ง `created_at` ย้อนหลัง 400 วันและเหลืออายุ 1 ชั่วโมง เรียก `/api/me` ได้ 200 แล้วอายุในฐานยืดออกอีกประมาณ 7 วัน โดยไม่มี `Set-Cookie`
- โจมตีจริง: cookie ที่ถูกขโมย ถ้าถูกใช้อย่างน้อยทุก 6-7 วันจะใช้ได้ตลอด เจ้าของ sign-out จากเครื่องตัวเองไม่กระทบ session ที่ถูกขโมยไปเป็นอีกแถว และไม่มีทางสั่งออกจากทุกเครื่อง ถ้าเป็น cookie เดียวกัน sign-out จะลบได้
- แก้: กำหนดอายุสูงสุดนับจาก `created_at` และเปิดทางเพิกถอน session ทั้งหมดของตัวเอง
- ความมั่นใจ: เห็นจากโค้ด (กลไก) · เดา (ต้องขโมย cookie ได้ก่อน ซึ่งเป็น `HttpOnly`)

### S-4 · Low
**บัญชี Google คนละตัวที่อีเมลเดียวกันถูกผูกเข้าผู้ใช้เดิมอัตโนมัติ**
- ที่: `server/src/identity/auth.ts:65-70` (ไม่ได้ตั้ง `account.accountLinking`)
- ทดลองแล้ว: sign-in ด้วย Google subject ที่สองซึ่งอีเมลเดิมและ `email_verified: true` ได้ session ของผู้ใช้คนเดิม ผู้ใช้ 1 คนมี 2 subject
- โจมตีจริง: อีเมล Workspace ที่ถูกโอนให้คนใหม่ หรือ domain ที่หมดอายุแล้วมีคนจดต่อ คนใหม่จะเห็นประวัติผลทดสอบของคนเดิม
- แก้: ตั้ง `account.accountLinking.disableImplicitLinking: true` เพราะมี provider เดียว
- ความมั่นใจ: เห็นจากโค้ด (การผูก) · เดา (กรณีอีเมลถูกโอนกับ Google จริง)

### S-5 · Low · ต่อจากข้อ 3-1 (ส่วนที่เหลือ)
**เข้าระบบด้วย Google ID token ตรงๆ ได้ และใช้ token เดิมซ้ำได้**
- ที่: `server/src/app.ts:38`
- รายงานเดิมระบุแล้วว่าทางนี้คืน session token ใน body แต่ยังไม่ได้ทดสอบ ส่วนที่ใหม่คือการใช้ซ้ำ
- ทดลองแล้ว: token ที่เซ็นด้วย key ปลอม (แทน key ของ Google) ส่งโดยไม่มี `Origin` ได้ session และ `token` ใน body ส่ง token เดิมครั้งที่สองก็ได้ ส่วน `aud` ผิดได้ 401
- โจมตีจริง: คนที่ได้ ID token ของผู้ใช้ (ออกให้ client id ของแอปนี้) จากฐาน (ดู S-8) หรือ log สร้าง session ได้เรื่อยๆ ภายใน 1 ชั่วโมงตามอายุที่ library ยอมรับ แอปไม่ได้ใช้ทางนี้
- แก้: ปฏิเสธ request ของ `sign-in/social` ที่มี `idToken`
- ความมั่นใจ: เห็นจากโค้ด (กลไก) · เดา (ทางที่ผู้โจมตีจะได้ token)

### S-6 · Low
**env `TEST` หรือ `NODE_ENV=test` ปิดการตรวจ origin และ CSRF**
- ที่: `server/src/identity/auth.ts:71-74` (ไม่ได้ตั้ง `disableOriginCheck` / `disableCSRFCheck` จึงใช้ค่าตาม env ของ library)
- ทดลองแล้ว:

| กรณี | ไม่ตั้ง `TEST` | `TEST=1` |
|---|---|---|
| `callbackURL` ไปเว็บอื่น | 403 | 200 |
| `sign-out` พร้อม cookie จาก origin อื่น | 403 | 200 |
| callback ที่ไม่มี state cookie, `errorCallbackURL` ไปเว็บอื่น | sign-in ถูกปฏิเสธ 403 | 302 ไปเว็บอื่น |

- โจมตีจริง: ถ้าระบบ deploy มีตัวแปรชื่อ `TEST` อยู่ ผู้โจมตีสร้างลิงก์บน domain ของแอปที่พาเหยื่อไปเว็บหลอก โดยไม่มี error หรือคำเตือนตอนสตาร์ท การ CSRF ยังมี `SameSite=Lax` กันอีกชั้น
- เพิ่มเติมจากซอร์ส: `TEST` ข้ามการตรวจความยาว secret ด้วย
- แก้: ตั้ง `advanced.disableOriginCheck: false` และ `disableCSRFCheck: false` ตรงๆ (ยังไม่ได้ทดลองหลังตั้ง)
- ความมั่นใจ: เห็นจากโค้ด (กลไก) · เดา (โอกาสที่ production จะมีตัวแปรนี้)

### S-7 · Low
**ปลอมบรรทัด log ได้ผ่าน `callbackURL`**
- ที่: `server/src/identity/auth.ts:49-55` (logger ตัดค่า `params` แต่ไม่ตัดการขึ้นบรรทัดใหม่)
- ทดลองแล้ว: `callbackURL` ต่างเว็บที่มี newline ทำให้ log มีบรรทัดที่ขึ้นต้นด้วยข้อความของผู้ส่ง
- โจมตีจริง: คนที่ไม่ login แทรกบรรทัดปลอมให้ดูเป็น log ของระบบ เพื่อกลบร่องรอยหรือหลอกคนอ่าน log
- แก้: แทน `\r` และ `\n` ใน message ก่อนพิมพ์
- ความมั่นใจ: เห็นจากโค้ด

### S-8 · Low · ต่อจากข้อ 3-4
**Google `id_token` เก็บเป็น plaintext และวิธีแก้ของข้อ 3-4 ไม่ครอบคลุม**
- ที่: `server/src/identity/repositories/schema.ts:50`
- ทดลองแล้ว: `account.id_token` เป็น JWT อ่านได้ตรงๆ (ข้างในมีอีเมล ชื่อ รูป และ subject)
- จากซอร์ส: `encryptOAuthTokens` เข้ารหัสเฉพาะ access และ refresh token ส่วน `idToken` เก็บตามที่ได้มา
- โจมตีจริง: คนที่อ่านฐานหรือ backup ได้ข้อมูลส่วนบุคคล และถ้า token อายุไม่ถึง 1 ชั่วโมงใช้สร้าง session ได้ตาม S-5
- แก้: ตัด `idToken` (และ `accessToken` ที่ไม่ได้ใช้) ก่อนเก็บด้วย database hook
- ความมั่นใจ: เห็นจากโค้ด

### S-9 · Low
**แถว session ที่หมดอายุ (มี IP และ user agent) ไม่ถูกลบ**
- ที่: `server/src/identity/repositories/schema.ts:30-31`, `server/src/identity/auth.ts:43-76`
- จากซอร์ส: library ลบ session หมดอายุเมื่อ token นั้นถูกส่งเข้ามาอีก ไม่มี job ลบ และแอปไม่ได้ใช้ `ip_address` / `user_agent`
- โจมตีจริง: ฐานรั่วแล้วได้ประวัติ IP และอุปกรณ์ของผู้ใช้ย้อนหลังไม่จำกัด
- แก้: ตั้ง `disableIpTracking` ถ้าไม่ใช้ IP (ดูผลต่อ S-2 ก่อน เพราะจะปิด rate limit ด้วย) และมีงานลบ session หมดอายุ
- ความมั่นใจ: เห็นจากโค้ด (ไม่ได้ทดลองการลบ)

### S-10 · Low (dev เท่านั้น)
**หน้า `/api/scalar` โหลดสคริปต์จาก CDN โดยไม่ตรึงเวอร์ชัน**
- ที่: `server/src/dev-routes.ts:16`
- ทดลองแล้ว: HTML อ้าง ESM จาก jsDelivr โดยไม่ระบุเวอร์ชันและไม่มี integrity
- โจมตีจริง: ถ้า package บน CDN ถูกยึด สคริปต์จะรันบน origin เดียวกับ dev API และเรียกได้ด้วย session ของนักพัฒนา (อ่าน `/api/me`, ผลทดสอบ) ข้อมูลอยู่ในฐาน dev เท่านั้น
- แก้: ส่ง `cdn` ที่ระบุเวอร์ชันตายตัวให้ `Scalar()` หรือเสิร์ฟไฟล์จาก `node_modules`
- ความมั่นใจ: เห็นจากโค้ด (การโหลด) · เดา (CDN ถูกยึด)

### S-11 · Low
**`/api/auth/error` แสดงข้อความที่คนอื่นกำหนดบน domain ของแอป**
- ที่: `server/src/app.ts:44`
- ทดลองแล้ว:
  - ไม่ใช่ production: หน้า HTML แสดงข้อความจาก `error_description` ตัว tag ถูก escape (ไม่พบ XSS ในค่าที่ลอง)
  - `NODE_ENV=production`: 302 ไป `/?error=...&error_description=...` พร้อมข้อความเดิม
- โจมตีจริง: ส่งลิงก์ domain จริงที่มีข้อความหลอก เช่น ให้โทรหาเบอร์ปลอม และหน้าบ้านในอนาคตถ้าแสดง `error_description` ด้วย HTML จะเป็น XSS
- แก้: ตั้ง `onAPIError.errorURL` ไปหน้าของแอปที่แสดงเฉพาะข้อความที่กำหนดไว้ตาม error code
- ความมั่นใจ: เห็นจากโค้ด (การแสดง) · เดา (ผลกับหน้าบ้านที่ยังไม่มี)

### S-12 · Low
**ไม่มี `.gitignore` ที่ root จึงกัน `.env` แค่ใน `server/`**
- ที่: `server/.gitignore:2-3` (ไฟล์ ignore ไฟล์เดียวของ repo)
- ตรวจแล้ว: `git check-ignore .env` ที่ root ได้ผลว่าไม่ถูก ignore ตอนนี้ยังไม่มีไฟล์นี้
- โจมตีจริง: วาง `.env` ที่ root หรือในโฟลเดอร์หน้าบ้านใหม่ แล้ว commit ติดไปกับ `git add`
- แก้: เพิ่ม `.gitignore` ที่ root ที่มี `.env`, `.env.*`, `!.env.example`
- ความมั่นใจ: เห็นจากโค้ด

## ซ้ำกับรายงานเดิม (ไม่นับเป็นข้อใหม่)

| สิ่งที่พบอีกครั้ง | ซ้ำกับ | ยืนยันรอบนี้ด้วย |
|---|---|---|
| ไม่มี rate limit ของ endpoint ธุรกิจ | ซ้ำกับข้อ 7-1 | โค้ด (มี TODO ใน controller) |
| rate limit ของ auth ขึ้นกับ `NODE_ENV` | ซ้ำกับข้อ 3-2 | โค้ดและการทดลองใน S-2 |
| ไม่มี security headers และ `Cache-Control` | ซ้ำกับข้อ 7-4 | ทดลอง (ตารางด้านล่าง) |
| OAuth access/refresh token เป็น plaintext | ซ้ำกับข้อ 3-4 | ทดลอง (access token) |
| `Secure` cookie และความยาว secret ไม่ถูกบังคับ | ซ้ำกับข้อ 3-5 | โค้ด |
| default `DATABASE_URL` เงียบ (`db/client.ts:6`, `drizzle.config.ts:12`, `seed.ts:10`) | ซ้ำกับข้อ 1-5 | ค้นในโค้ด |
| `pg.Pool` ไม่มี timeout | ซ้ำกับข้อ 1-4 | โค้ด |
| cache ล้มเงียบ | ซ้ำกับข้อ 1-6 | โค้ด |
| ผล guest และ `guest_token` ไม่หมดอายุ | ซ้ำกับข้อ 2-3 | โค้ด |
| ลบบัญชีไม่ได้ | ซ้ำกับข้อ 2-4 | โค้ด (FK `restrict`) |
| `guest_token` เก็บเป็นค่าตรง | ซ้ำกับข้อ 4-1 | โค้ด |
| cache key ไม่แยก environment | ซ้ำกับข้อ 5-2 | โค้ด |
| `public/index.ts` ส่งออกตาราง `testResult` | ซ้ำกับข้อ 5-3 | โค้ด |
| ปิดลิงก์แชร์ไม่ได้ | ซ้ำกับข้อ 6-1 | โค้ด |
| esbuild มีช่องโหว่ | ซ้ำกับข้อ B-1 | `bun audit` |

ข้อ 2-2, 6-2, 8-1 ถึง 8-4 ไม่ได้ตรวจซ้ำอย่างเจาะจงในรอบนี้

### ข้อที่รายงานเดิมแก้แล้ว: ผลตรวจซ้ำ

| ข้อ | ผลรอบนี้ |
|---|---|
| 1-1 | โค้ดมี `redactForLog` · ทดลองกรณี code exchange ล้ม: log ไม่มี client secret และ code · ไม่ได้ทดลองกรณี DB ล้มซ้ำ |
| 1-2 | container bind ที่ `127.0.0.1` |
| 1-3 | โค้ดกำหนด `hostname` เป็น loopback |
| 3-1, 3-3 | ทดลอง path นอกรายการและรูปแบบแปลงของ path ได้ 404 ทั้งหมด · ส่วนที่เหลือดู S-5 |
| 2-1, 5-1, 7-2, 7-3, 7-5 | อ่านโค้ดแล้วการแก้ยังอยู่ ไม่ได้ทดลองซ้ำ |

## ผลตามหัวข้อ

### 1) OWASP API Security Top 10 (2023) ราย endpoint

| Endpoint | API1 BOLA | API3 เปิดเผย / mass assignment | API4 ทรัพยากร | API5 |
|---|---|---|---|---|
| `GET /api/questions` | ไม่มี object | คืนแค่ `id`, `text` | ข้อมูลคงที่ | สาธารณะ |
| `POST /api/test/submit` | สร้างใหม่ | field เกินถูกตัดทิ้ง (ทดลอง) | ซ้ำกับข้อ 7-1 | สาธารณะ |
| `GET /api/results/:resultId` | ผ่าน (ทดลอง 404) | ไม่คืนเจ้าของ | ซ้ำกับข้อ 7-1 | guest token หรือ session |
| `GET /api/results` | ผ่าน (ทดลอง) | whitelist | หน้าละ 10, `page` จำกัด | session |
| `POST /api/results/:resultId/claim` | ผ่าน (ทดลอง) | ไม่รับ user id | ซ้ำกับข้อ 7-1 | session และ guest token |
| `GET /api/me` | ของตัวเอง | 4 field | ซ้ำกับข้อ 7-1 | session |
| `POST /api/share` | ผ่าน (ทดลอง) | รับแค่ `resultId` | 1 ผลต่อ 1 ลิงก์ | เจ้าของ |
| `GET /api/share/:shareToken` | share token คือสิทธิ์ | anonymous (ทดลอง) | ซ้ำกับข้อ 7-1 | สาธารณะ |
| `GET /api/share/:shareToken/compare` | ผ่าน (ทดลอง) | `label`, `myType`, `theirType` | ซ้ำกับข้อ 7-1 | ลิงก์และเจ้าของ |
| `/api/auth/sign-in/social` | ไม่มี object | S-5 | S-1, S-2 | สาธารณะ |
| `/api/auth/callback/google` | ผูกกับ state cookie | S-4 | S-2 | สาธารณะ |
| `/api/auth/get-session`, `sign-out` | ของตัวเอง | ตัด `token`, IP, UA แล้ว | S-3 | cookie |
| `/api/auth/error` | ไม่มี object | S-11 | S-2 | สาธารณะ |
| `/api/doc`, `/api/scalar`, `/api/dev/auth-test` | ไม่มี object | เฉพาะ `dev.ts` | ไม่เกี่ยว | ไม่อยู่ใน `createApp`; S-10 |

- API5: ไม่มีฟังก์ชัน admin
- API7: ไม่พบการ fetch URL ที่ผู้ใช้ส่งมา
- API8, API9, API10: ดู S-6, S-10, S-11 และข้อ 7-4

### HTTP security headers (ระดับโค้ด) · ซ้ำกับข้อ 7-4

ทดลองดูชื่อ header ของ `/api/questions`, `/api/me` (401), `/api/auth/get-session`, `/api/auth/error`, `/api/scalar`, `/api/dev/auth-test` และ 404

| Header | ผล |
|---|---|
| `Cache-Control` | มีเฉพาะ `get-session` (`no-store` ตามซอร์สของ library) |
| `Content-Security-Policy` / `frame-ancestors` | ไม่มี |
| `Strict-Transport-Security` | ไม่มี |
| `X-Content-Type-Options` | ไม่มี |
| `X-Frame-Options` | ไม่มี |
| `Referrer-Policy` | ไม่มี |
| `Access-Control-Allow-*` | ไม่มี (ตั้งใจ ตาม ADR-007) |

ค่าบน production อาจถูกเติมโดย proxy จึงอยู่ใน "ยังไม่ได้ตรวจ"

### 2) การยืนยันตัวตนและ session

- cookie จาก callback: `HttpOnly`, `SameSite=Lax`, `Path=/`, อายุ 7 วัน (ทดลองบน `http` จึงไม่มี `Secure` ดูข้อ 3-5)
- ตรวจ origin และ `callbackURL` ทำงานเมื่อไม่ตั้ง `TEST` ดู S-6
- `sign-in/social` แบบ `text/plain`, form และ multipart จากต่างเว็บได้ 415
- session token เก็บในฐานเป็นค่าตรง แต่ส่ง token จากฐานเป็น cookie โดยไม่มีลายเซ็นได้ 401 (ทดลอง) การอ่านฐานอย่างเดียวจึงยังสร้าง cookie ไม่ได้
- ปัญหาที่พบ: S-2, S-3, S-4, S-5, S-8

### 3) guest token และ share token

- สร้างด้วย `crypto.randomUUID()` ทั้งคู่ result id ใช้ UUID จากฐาน ไม่มีเลขไล่ลำดับออกสู่ API
- share token ค้นด้วย `WHERE token = ?` และ guest token เทียบด้วย `===` ไม่ใช่ constant-time ไม่นับเป็นความเสี่ยงเพราะค่าเป็น UUID สุ่ม (เดา: การวัดเวลาผ่านเครือข่ายใช้ไม่ได้จริง)
- การเดาค่าไม่เป็นความเสี่ยงจริง แม้ไม่มี rate limit
- guest token ใช้ไม่ได้หลัง claim (ทดลอง 404)
- ไม่พบข้อใหม่

### 4) การ claim ผล

- ผู้ใช้ 2 คน claim ผลเดียวกันพร้อมกัน 20 รอบ: ได้ `200 + 404` ทุกรอบ (ทดลอง)
- ผู้ใช้คนเดียว claim พร้อมกัน 10 request: 200 ทั้งหมด (ทดลอง)
- เป็น `UPDATE` มีเงื่อนไขคำสั่งเดียวใน transaction
- ไม่พบข้อใหม่ (8-1 เรื่อง driver ยังมีผล)

### 5) input และ query

- ค่าผิดรูปใน `X-Guest-Token` (ข้อความคล้าย SQL, ยาว 8,000, `{}`) ที่ get, claim, share ได้ 404 ไม่มี 500
- `page` ผิดรูปได้ 400 · body เป็น `null`, array, ซ้อนลึก 8,000 ชั้น, มี `__proto__` ได้ 400
- query ของแอปทุกตัวใช้ Drizzle builder ส่งค่าเป็นพารามิเตอร์ การค้น `sql` template พบเฉพาะ check constraint ใน `schema.ts` และ `excluded.<column>` ใน `seed-reference-data.ts` ซึ่งเป็นข้อความคงที่ ไม่พบ `sql.raw`
- `db/testing/test-database.ts` ต่อชื่อฐานใน `CREATE DATABASE` หลังตรวจ `^[a-z0-9_]+$` (โค้ดทดสอบเท่านั้น)
- ไม่พบข้อใหม่

### 6) error และ log

- 500 ใช้ข้อความคงที่ · `seed.ts` พิมพ์แค่ error code · `cache-from-env.ts` พิมพ์แค่ชื่อตัวแปร · `upstash-smoke.ts` พิมพ์ OK/FAIL
- ไม่มี request logger ในแอป
- จากซอร์ส: `better-call` มี `console.error` ตรงที่ไม่ผ่าน `redactForLog` ในทางสำรองเมื่อ router ไม่มี `onError` Better Auth กำหนด `onError` ไว้ จึงคาดว่าไม่ถึง (เดา)
- ปัญหาที่พบ: S-7

### 7) dependency

รัน `bun audit` เมื่อ **2026-12-03 10:35 (+07:00)** ด้วย Bun 1.4.2 ผลเปลี่ยนตามเวลา ไม่ได้ install, update หรือ fix

- 1 moderate: `esbuild` ช่วง `<=0.24.2` (GHSA-67mh-4wv8-2f99) · ซ้ำกับข้อ B-1
- `bun audit` แสดงว่าโหลด `server/.env` ตามปกติของ Bun ไม่มีค่าถูกพิมพ์

### 8) PII, secret และค่า default

**ข้อมูลที่เก็บ**

| ที่ | ข้อมูล | แอปใช้ไหม |
|---|---|---|
| `user` | อีเมล ชื่อ รูป | ใช้ (`/api/me`) |
| `account` | subject, scope, access token, id token | ใช้แค่ subject (S-8) |
| `session` | token, IP, user agent | ใช้แค่ token (S-9) |
| `test_result` | คะแนนและ type ผูกกับผู้ใช้ | ใช้ |
| `verification` | state, code verifier, ข้อมูลที่ client ส่งมา | S-1 |

- scope ที่ได้คือ `openid email profile`
- ข้อมูลที่ส่งออก: `/api/me` 4 field · ผลที่แชร์ไม่มีข้อมูลเจ้าของ
- `resultId`, `shareToken`, `myResultId` อยู่ใน URL จึงอาจเข้า log ของ proxy (ดู "ยังไม่ได้ตรวจ")

**secret ใน repo**

- `server/.env` ถูก ignore (`server/.gitignore:2`) และไม่พบว่าเคยถูก commit ไฟล์ env ที่ commit มีแค่ `server/.env.example`
- ค้นรูปแบบ secret ของ Google, GitHub, private key, host ของ Upstash และ Neon ในไฟล์ที่ track: ไม่พบ · ค้นประวัติ git เฉพาะ Google, Upstash, private key: ไม่พบ (ตัวอย่างสังเคราะห์ยืนยันว่า pattern จับได้) เป็นการค้นตามรูปแบบ ไม่ใช่การพิสูจน์ว่าไม่มี secret
- ไม่พบอีเมลของผู้ให้บริการทั่วไปในไฟล์ที่ track

**ค่า default และค่าปลอมที่อาจหลุดไป production**

| ไฟล์:บรรทัด | เป็นอะไร | หมายเหตุ |
|---|---|---|
| `server/src/db/client.ts:6` | URL ฐาน dev เป็น fallback | ซ้ำกับข้อ 1-5 |
| `server/drizzle.config.ts:12` | เหมือนกัน | ซ้ำกับข้อ 1-5 |
| `server/src/assessment/repositories/seed.ts:10` | เหมือนกัน | ซ้ำกับข้อ 1-5 |
| `server/docker-compose.yml:9` | รหัสฐาน dev | bind loopback แล้ว (ข้อ 1-2) |
| `server/.env.example:2`, `:9` | มีค่า dev (`DATABASE_URL`, `BETTER_AUTH_URL`) | ถ้าคัดลอกไป production จะได้ฐานหรือ `http` ผิด (ข้อ 1-5, 3-5) ส่วน secret ว่าง |
| `server/src/identity/testing/fake-google.ts:13-18` | secret และ client ปลอมของเทส | ไม่พบว่าโค้ด production import |

## ยังไม่ได้ตรวจ

ทุกข้อในหัวข้อนี้ **ยังสรุปไม่ได้ว่าปลอดภัย**

- **Google จริง:** ค่า redirect URI และ consent screen ใน console, การ sign-in จริงหลังแก้ 3-1, พฤติกรรมเมื่ออีเมลถูกโอน (S-4), ID token จริง (S-5)
- **Neon:** การบังคับ TLS ของ connection, สิทธิ์ของ role ที่แอปใช้, การเข้ารหัสและสิทธิ์เข้าถึง backup, driver ที่จะใช้ (ข้อ 8-1)
- **Upstash:** การแยกฐานต่อ environment, สิทธิ์ของ token, ข้อมูลที่ SDK ส่งเพิ่ม
- **Cloudflare / proxy:** rate limit, header ที่ใช้บอก IP (S-2), security headers ที่เติมให้, cache rule, การเก็บ URL ที่มี share token และ OAuth `code` ใน log
- **production:** ยังไม่มี entry ของ production · ค่าจริงของ `NODE_ENV`, `TEST`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_SECRETS` · security headers และ `Secure` cookie จริง · ใครอ่าน log ได้
- **หน้าบ้าน:** ยังไม่มี จึงตรวจ XSS, การเก็บ guest token และการแสดง `error_description` ไม่ได้
- **เครื่องนักพัฒนา:** เนื้อหาและความแข็งแรงของ secret ใน `server/.env`
- **supply chain:** ตรวจเฉพาะ advisory ที่ `bun audit` รู้ ไม่ได้ตรวจโค้ดของ package หรือสคริปต์จาก CDN
- **เทส:** ไม่ได้รันชุดเทส จึงไม่ยืนยันว่า HEAD นี้เขียว และไม่ได้อ่านไฟล์เทสเป็นการรีวิว
- **เนื้อหา:** ข้อความใน `seed-data.ts` ไม่ได้ตรวจทาน

## นอกขอบเขต (จดไว้)

- การยืดอายุ session ฝั่ง server (S-3) ไม่ส่ง cookie ใหม่ ผู้ใช้อาจถูกออกจากระบบหลัง 7 วันถ้าหน้าบ้านไม่เรียก `get-session` (เดา)
- จากซอร์ส: ตัวแปร `BETTER_AUTH_SECRETS` ถ้ามีจะใช้แทน secret ที่โค้ดส่งให้
- `.claude/settings.json` ห้าม `Edit` ไฟล์ `.env` แต่ไม่ได้ห้าม `Read`
- `.claude/CLAUDE.md` ยังระบุ 2-1 เป็นงานถัดไป แต่รายงานเดิมบันทึกว่าแก้แล้ว
- หัวข้อสถานะการแก้ในรายงานเดิมยังเขียนว่า "ยังไม่ commit" แต่ tree สะอาดที่ HEAD นี้

## หมายเหตุ 2026-12-03: แก้ S-1, S-5, S-6 (ยังไม่ commit)

### แก้ข้อความของ S-1 ที่ไม่ครบ

S-1 ด้านบนระบุแค่ `additionalData` ที่จริง `callbackURL`, `errorCallbackURL` และ `newUserCallbackURL` แบบ relative path ก็ถูกเก็บลง `verification` เช่นกัน (ทดลองบน `mbti_test` ก่อนแก้: 15,000 ตัวอักษร ได้ 200 และแถวละประมาณ 15 KB ทั้งสามช่อง) การปฏิเสธแค่ `additionalData` ตามคำแนะนำเดิมจึงไม่พอ

### สถานะ

| ID | สถานะ | แก้ที่ | หลักฐาน |
|---|---|---|---|
| S-1 | แก้ขนาดต่อแถวแล้ว **จำนวนแถวยังไม่จำกัด** | `identity/middleware/social-sign-in-body.ts` (allowlist 4 field, URL ละไม่เกิน 512 ตัวอักษร), `MAX_AUTH_BODY_BYTES` (2 KB) ใน `app.ts` | `identity/auth-sign-in-body.test.ts` |
| S-5 | ปิดแล้วจากการแก้ S-1 (`idToken` ไม่อยู่ใน allowlist ได้ 400) | เหมือน S-1 | เทสเดียวกัน (ใช้ token ที่ library ยอมรับ) |
| S-6 | แก้แล้วสองชั้น | `disableOriginCheck: false`, `disableCSRFCheck: false` ใน `createAuth` · `refuseTestEnv` ใน `authConfigFromEnv` | `identity/auth-origin-check.test.ts` |

- **ถ้าวันหนึ่งต้องใช้ ID token sign-in ต้องทบทวน S-5 ก่อน** (ใช้ token ซ้ำได้ ไม่บังคับ nonce และคืน session token ใน body) และถ้าจะเพิ่ม field อื่นใน allowlist ให้ดูก่อนว่า library เก็บค่านั้นหรือไม่
- จำนวนแถว `verification` ยังขึ้นกับ rate limit (7-1 และ S-2) และยังไม่มีงานลบแถวหมดอายุ
- `bun run verify` เขียว: 42 ไฟล์ 692 เทส เทสเดิมไม่ต้องแก้ และไม่มีเทสเดิมเรียก `authConfigFromEnv`
- RED ก่อนแก้: เทสใหม่ 48 ตัว แดง 35 ตัว

### Mutation (รันครั้งเดียวแต่ละข้อ แล้วคืนค่า ไม่มีเทสถาวรของ mutation)

แดงที่ assertion: ไม่ mount allowlist · เพดาน auth เป็น 16 KB · `strictObject` เป็น `object` · ไม่จำกัดความยาว URL · รับ provider อะไรก็ได้ · ไม่ตรวจ media type · ถอด `disableOriginCheck` · ตั้ง `disableCSRFCheck: true` · ไม่เรียกตัวเช็ก env · ตัวเช็กไม่ดู `TEST` · ตัวเช็กไม่ดู `NODE_ENV`

**ไม่แดง:** ถอด `disableCSRFCheck: false` เดี่ยวๆ เพราะค่าเริ่มต้นเป็น false อยู่แล้ว บรรทัดนี้จึงไม่มีหลักฐานจาก mutation
