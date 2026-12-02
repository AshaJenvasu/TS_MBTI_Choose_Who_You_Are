# INVENTORY — SHAPE-1 รอบ 1: รูปทรง response ของทุก endpoint (อ่านอย่างเดียว)

วันที่: 2026-12-02 · ขอบเขต: ข้อเท็จจริงเท่านั้น ไม่เสนอรูปทรงใหม่ ไม่ตัดสินว่ารูปไหนถูก ไม่แก้ไฟล์อื่น ไม่แตะฐานข้อมูล ไม่รันเทส/seed/migration

ป้ายหลักฐาน: **[อ่านจากโค้ด]** อ่านตรงจากไฟล์ที่ระบุ · **[วิเคราะห์ ยังไม่ทดสอบ]** สรุปจากการอ่าน ไม่ได้รันพิสูจน์ · **[ไม่รู้]** ไม่มีหลักฐานใน repo
พาธทั้งหมดสัมพัทธ์กับ `server/` (เช่น `src/app.ts`) เว้นแต่ระบุอย่างอื่น

---

## 0) ภาพรวมการค้นหา

ที่มาของรายการ route: `src/app.ts:21-42` (ประกอบ route ทั้งหมดใน `createApp`) และ `src/dev.ts:15-18` (route เฉพาะเซิร์ฟเวอร์ dev) + ค้น `createRoute(` ทุกไฟล์ที่ไม่ใช่เทส [อ่านจากโค้ด]

| กลุ่ม | จำนวน | รายการ |
|---|---|---|
| Route ที่นิยามด้วย `createRoute` (อยู่ใน OpenAPI) | **8** | `POST /test/submit`, `GET /results/{resultId}`, `GET /results`, `POST /results/{resultId}/claim`, `POST /share`, `GET /share/{shareToken}`, `GET /share/{shareToken}/compare`, `GET /api/me` |
| Route ของ Better Auth (ไม่อยู่ใน OpenAPI) | 1 (wildcard) | `GET, POST /api/auth/*` (`src/app.ts:27`) |
| Route เฉพาะ dev (ไม่อยู่ใน `createApp`) | 3 | `GET /doc`, `GET /scalar`, หน้าทดสอบ Google sign-in (`src/dev.ts:15-18`) |

- Route ที่ response มี "ข้อมูลที่ขอ" (mbtiType / character / house / golden pair / compatible-challenging / label / breakdown) อย่างน้อยหนึ่งอย่าง: **6 จาก 8** (`POST /test/submit`, `GET /results/{resultId}`, `GET /results`, `POST /results/{resultId}/claim`, `GET /share/{shareToken}`, `GET /share/{shareToken}/compare`)
- Route ที่ response มี character: **5** (submit, get-by-id, list, claim, share view) · มี house: **3** (submit, get-by-id, share view)
- ไม่มีข้อมูลเหล่านี้: `POST /share` (คืน `shareToken` อย่างเดียว), `GET /api/me` (โปรไฟล์ผู้ใช้), `/api/auth/*` และ route dev [อ่านจากโค้ด]
- `GET /results`, `POST /results/{resultId}/claim`, `GET /api/me` ลงทะเบียนเฉพาะเมื่อส่ง `auth` เข้า `createApp` (`src/app.ts:26-31`) [อ่านจากโค้ด]
- `/doc` (สร้าง OpenAPI document) ถูกเรียกที่ `src/dev.ts:15` เท่านั้น `createApp` ไม่เรียก `app.doc(...)` [อ่านจากโค้ด]

---

## 1) ตารางสรุปทุก endpoint

คอลัมน์ "สิทธิ์": guest = `X-Guest-Token` · session = คุกกี้ session (Better Auth) · optional = ส่งอย่างใดอย่างหนึ่ง (header ก่อน แล้วค่อย session) · public = ไม่อ่าน credential ใดเลย

### 1.1 `POST /test/submit`
| หัวข้อ | ข้อเท็จจริง |
|---|---|
| สิทธิ์ | optional: guest ไม่ต้องส่งอะไร (ได้ `guestToken` ใหม่) / มี session → ผลเป็นของ user (`guestToken` = null) (`src/assessment/controllers/submit-test.controllers.ts:28-29,76-77`) |
| Response สำเร็จ | 201 |
| โครงสร้าง | `resultId` uuid · `guestToken` uuid **nullable** · `mbtiType` string(4) · `character` { `name` string · **`house` string** · `imageUrl` string · `description` string } · `goldenPairType` string(4) · `breakdown` { `ei`,`sn`,`tf`,`jp`: int 0-100 } |
| Zod schema | `src/assessment/schema/submit-test.schema.ts:60-77` (`SubmitTestResponse`); `Breakdown` ที่ `src/assessment/schema/breakdown.schema.ts:14-21` |
| ฟังก์ชันที่ประกอบ object | `submitTest` — `src/assessment/services/submit-test.services.ts:61-73` (type `SubmitTestResult` `:9-21`); query `findCharacterAndGoldenPairByMbtiType` — `src/assessment/repositories/submit-test.repository.ts:6-20`; controller ส่งต่อด้วย `c.json(result, 201)` (`submit-test.controllers.ts:79`) |
| เทสที่ล็อกรูปทรง | `src/assessment/controllers/submit-test.controllers.test.ts`: `returns 201 with guestToken and the full result shape` (keys `:86-103`), `returns the character stored for that type in the reference data` (`:106-120`), breakdown `:364-380,428-455`, OpenAPI `Ticket 5 — OpenAPI` (`:455-470`) |
| อยู่ใน OpenAPI | ใช่ — `createRoute` `submit-test.controllers.ts:23-52`; เทสเอกสาร `describes POST /test/submit` (`submit-test.controllers.test.ts:287`) |

### 1.2 `GET /results/{resultId}`
| หัวข้อ | ข้อเท็จจริง |
|---|---|
| สิทธิ์ | optional (เจ้าของผลเท่านั้น: `X-Guest-Token` ก่อน แล้ว session; ไม่ใช่เจ้าของ/ไม่มี → 404) (`src/assessment/controllers/get-result.controllers.ts:29-31,66-71`) |
| Response สำเร็จ | 200 |
| โครงสร้าง | `mbtiType` string(4) · `character` { `name`,`imageUrl`,`description` string } · **`house` string (ระดับบน)** · `goldenPair` string(4) · `compatibleTypes` string(4)[] · `challengingTypes` string(4)[] · `breakdown` { `ei`,`sn`,`tf`,`jp` int 0-100 } — ไม่มี field nullable |
| Zod schema | `src/assessment/schema/get-result.schema.ts:22-38` (`GetResultResponse`) |
| ฟังก์ชันที่ประกอบ object | `getResult` — `src/assessment/services/get-result.services.ts:80-98` (type `GetResultResponse` `:15-23`); query `findResultWithTypeInfoById` `src/assessment/repositories/get-result.repository.ts:6-28`, `findCompatibilityByType` `:31-40` (เรียงตาม `other_type` ก-ฮ/A-Z); `compatibleTypes`/`challengingTypes` มาจากแคช (`cacheAside`) หรือ query นี้ (`get-result.services.ts:71-78`) |
| เทสที่ล็อกรูปทรง | `src/assessment/controllers/get-result.controllers.test.ts`: `returns 200 with the full result for the matching guest token` (keys `:116-139`), `the session user sees their own result: 200 with the full body` (`:311-320`), `describes GET /results/{resultId} with 200, 400, 404 and 500` (`:427-460`); แคช `get-result-cache.controllers.test.ts` |
| อยู่ใน OpenAPI | ใช่ — `get-result.controllers.ts:24-55` |

### 1.3 `GET /results` (ประวัติ)
| หัวข้อ | ข้อเท็จจริง |
|---|---|
| สิทธิ์ | session บังคับ (`requireAuth`, 401 ถ้าไม่มี) (`src/assessment/controllers/list-results.controllers.ts:34-36`) |
| Response สำเร็จ | 200 |
| โครงสร้าง | `items`[] ของ { `id` uuid · `mbtiType` string(4) · `character` { `name`,`imageUrl` string } · `createdAt` ISO datetime string } + `page`,`pageSize`,`total`,`totalPages` (int) — ไม่มี nullable |
| Zod schema | `src/assessment/schema/list-results.schema.ts:5-15` (`ResultListItem`), `:39-50` (`ListResultsResponse`) |
| ฟังก์ชันที่ประกอบ object | `toResultListItem` `src/assessment/services/list-results.services.ts:22-27`; `listResults` `:43-55`; query `findResultsByUserId` `src/assessment/repositories/list-results.repository.ts:10-29` |
| เทสที่ล็อกรูปทรง | `src/assessment/controllers/list-results.controllers.test.ts`: `returns every result of the user, ordered by created_at DESC, as whitelisted DTOs` (keys `:155-161`), `the item schema lists only the whitelisted fields` (`:292-298`), OpenAPI `:277,502` |
| อยู่ใน OpenAPI | ใช่ — `list-results.controllers.ts:27-57` (เฉพาะเมื่อมี `auth`) |

### 1.4 `POST /results/{resultId}/claim`
| หัวข้อ | ข้อเท็จจริง |
|---|---|
| สิทธิ์ | session บังคับ + header `X-Guest-Token` ของผลที่จะ claim (`src/assessment/controllers/claim-result.controllers.ts:30-32`) |
| Response สำเร็จ | 200 |
| โครงสร้าง | เหมือน item ของ `GET /results` ทุกประการ (ใช้ schema `ResultListItem` ตัวเดียวกัน): `id`, `mbtiType`, `character` { `name`,`imageUrl` }, `createdAt` |
| Zod schema | `ResultListItem` `src/assessment/schema/list-results.schema.ts:5-15` (อ้างที่ `claim-result.controllers.ts:36`) |
| ฟังก์ชันที่ประกอบ object | `claimResult` `src/assessment/services/claim-result.services.ts:17-32` → `toResultListItem` (ฟังก์ชันเดียวกับ list); query `findOwnedResultItem` `src/assessment/repositories/claim-result.repository.ts:38-51` |
| เทสที่ล็อกรูปทรง | `src/assessment/controllers/claim-result.controllers.test.ts`: `returns 200 with the short item, and GET /results now lists it` (keys `:94-95`), `is documented` (`:230`) |
| อยู่ใน OpenAPI | ใช่ — `claim-result.controllers.ts:24-57` (เฉพาะเมื่อมี `auth`) |

### 1.5 `POST /share`
| หัวข้อ | ข้อเท็จจริง |
|---|---|
| สิทธิ์ | optional (เจ้าของผลเท่านั้น) (`src/sharing/controllers/create-share.controllers.ts:45-46,93-95`) |
| Response สำเร็จ | 201 (สร้างใหม่) หรือ 200 (มีลิงก์แล้ว) |
| โครงสร้าง | `shareToken` uuid — ไม่มีข้อมูลบ้าน/ตัวละคร/type |
| Zod schema | `src/sharing/schema/create-share.schema.ts:30-34` (`CreateShareResponse`) |
| ฟังก์ชันที่ประกอบ object | controller ประกอบ `{ shareToken }` เอง (`create-share.controllers.ts:98-99`) จากผล `createShare` (`src/sharing/services/create-share.services.ts` — ไฟล์นี้ไม่ได้เปิดอ่านรอบนี้ ดู "ไม่รู้") |
| เทสที่ล็อกรูปทรง | `src/share-create.test.ts`: `guest token: returns 201 with { shareToken } and exactly one share_link row` (`:137`), `Object.keys … toEqual(["shareToken"])` (`:276`), OpenAPI `POST /share — OpenAPI` (`:340,345`) |
| อยู่ใน OpenAPI | ใช่ — `create-share.controllers.ts:40-78` |

### 1.6 `GET /share/{shareToken}` (SharedResultView)
| หัวข้อ | ข้อเท็จจริง |
|---|---|
| สิทธิ์ | public (ไม่มี header schema ไม่มี security; ไม่อ่าน credential) (`src/sharing/controllers/view-share.controllers.ts:13-16,23`) |
| Response สำเร็จ | 200 |
| โครงสร้าง | `mbtiType` string(4) · `character` { `name`,`imageUrl`,`description` string } · **`house` string (ระดับบน)** · `goldenPair` string(4) — ไม่มี nullable ไม่มี id/วันที่/คะแนน |
| Zod schema | `src/sharing/schema/view-share.schema.ts:11-24` (`SharedResultViewResponse`, ชื่อ OpenAPI `SharedResultView`) |
| ฟังก์ชันที่ประกอบ object | `toSharedResultView` `src/sharing/acl/shared-result-view.ts:16-27` (type `SharedResultView` `:4-9`) ← `viewShare` `src/sharing/services/view-share.services.ts:17-28` ← `findResultAfterShareTokenCheck` `src/assessment/public/index.ts:47-52` (type `SharedResultData` `:28-33`) ← query `findSharedResultById` `src/assessment/repositories/shared-result.repository.ts:9-28` (query ประกอบ `character { name, imageUrl, description }` เป็น object ซ้อนใน SELECT `:12-17`) |
| เทสที่ล็อกรูปทรง | `src/share-view.test.ts`: `returns 200 with exactly the SharedResultView, field for field the same as GET /results/:resultId` (`:109-125`), `a signed-in owner's result: the body has no resultId/userId/…` (AC2 `:178`), OpenAPI `is documented as public … allowlisted 200 schema` (`:271`); `src/sharing/acl/shared-result-view.test.ts`: `returns exactly the allowlisted fields, in the allowlisted shape`, `an extra field on the Assessment data … never reaches the view`; `src/assessment/public/public.test.ts:146-168` |
| อยู่ใน OpenAPI | ใช่ — `view-share.controllers.ts:18-42` |

### 1.7 `GET /share/{shareToken}/compare`
| หัวข้อ | ข้อเท็จจริง |
|---|---|
| สิทธิ์ | optional (ผู้ถามต้องพิสูจน์ว่าเป็นเจ้าของ `myResultId`: `X-Guest-Token` ก่อน แล้ว session) (`src/sharing/controllers/compare-share.controllers.ts:46-47,81-82`) |
| Response สำเร็จ | 200 |
| โครงสร้าง | `label` enum string (`SAME_TYPE`/`GOLDEN_PAIR`/`COMPATIBLE`/`CHALLENGING`/`NEUTRAL`) · `myType` string(4) · `theirType` string(4) — ไม่มีบ้าน/ตัวละคร/golden pair |
| Zod schema | `src/sharing/schema/compare-share.schema.ts:27-35` (`CompareShareResponse`; `label` สร้างจาก `COMPATIBILITY_LABELS as [string, ...string[]]` `:29` จึงชนิดใน Zod เป็น string) |
| ฟังก์ชันที่ประกอบ object | `compareShare` `src/sharing/services/compare-share.services.ts:31-59` (type `CompareShareResponse` `:19-23`); `compatibilityLabel` (pure) `src/sharing/services/compatibility-label.ts:29-39`; query `findTypePairFactsByTypes` `src/assessment/repositories/type-pair-facts.repository.ts:10-26` ผ่าน `findTypePairFacts` `src/assessment/public/index.ts:59-65` |
| เทสที่ล็อกรูปทรง | `src/share-compare.test.ts`: `GET /share/:shareToken/compare — AC1 owner compares` (`toEqual { label, myType, theirType }` `:134,146-150`), `the 200 schema has exactly label (the 5 codes), myType, theirType` (`:322-343`), `src/compatibility-label.test.ts` |
| อยู่ใน OpenAPI | ใช่ — `compare-share.controllers.ts:41-69` |

### 1.8 `GET /api/me` (นอกหัวข้อ แต่เป็น route ของ OpenAPI)
| หัวข้อ | ข้อเท็จจริง |
|---|---|
| สิทธิ์ | session บังคับ (`src/identity/controllers/me.controllers.ts:22-24`) |
| โครงสร้าง | `id` string · `email` string · `name` string · `image` string **nullable** — ไม่มีข้อมูล MBTI |
| Zod / ประกอบ | `src/identity/schema/me.schema.ts:5-12`; `toMe` `:17-22` |
| เทสที่ล็อก | `src/identity/controllers/me.controllers.test.ts`: `returns 200 with exactly id, email, name and image` (`:114-121`), `the 200 schema lists only the whitelisted fields` (`:236`) |
| OpenAPI | ใช่ — `me.controllers.ts:17-40` (เฉพาะเมื่อมี `auth`) |

### 1.9 หมายเหตุร่วมของ response
- Response ที่ส่งจริงเกิดจาก `c.json(<object ที่ service ประกอบ>, status)` ใน controller (`submit-test.controllers.ts:79`, `get-result.controllers.ts:74`, `list-results.controllers.ts:70`, `view-share.controllers.ts:58`, `compare-share.controllers.ts:85`) ไม่พบโค้ดที่ parse response ผ่าน Zod ตอนรัน [อ่านจากโค้ด: ค้นใน controller ทั้ง 8 ไฟล์] — รูปทรงบังคับด้วยชนิดตอน compile และเทสที่ตรวจ key [วิเคราะห์ ยังไม่ทดสอบ]
- `breakdown` นิยามครั้งเดียว: schema `breakdown.schema.ts:14-21` (ลงทะเบียนเป็น component `Breakdown`, เทสล็อกว่าทั้ง submit และ get-result อ้าง `$ref` เดียวกัน `submit-test.controllers.test.ts:463-466`), ฟังก์ชัน `toBreakdown` `src/assessment/services/breakdown.ts:25-32` ใช้ที่ `submit-test.services.ts:72` และ `get-result.services.ts:92-97`
- ค่า `ei/sn/tf/jp` = เปอร์เซ็นต์ของอักษรตัวแรกของแกน (E, S, T, J) ตัวเลขเต็ม 0-100 (`breakdown.schema.ts:3-11`)

---

## 2) ตารางเทียบข้าม endpoint (แถว = endpoint, คอลัมน์ = แนวคิด)

"—" = ไม่มีฟิลด์นั้นใน response

### 2.1 ตำแหน่งของ house และฟิลด์ของ character
| endpoint | house อยู่ที่ | ฟิลด์ใน `character` |
|---|---|---|
| POST /test/submit | **`character.house`** | `name`, `house`, `imageUrl`, `description` |
| GET /results/{resultId} | **`house` ระดับบน** | `name`, `imageUrl`, `description` |
| GET /results | — | `name`, `imageUrl` |
| POST /results/{resultId}/claim | — | `name`, `imageUrl` |
| GET /share/{shareToken} | **`house` ระดับบน** | `name`, `imageUrl`, `description` |
| GET /share/{shareToken}/compare | — | — (ไม่มี `character`) |
| POST /share | — | — |

### 2.2 key ที่ใช้เรียก type, golden pair, compatible/challenging
| endpoint | type ของผล | golden pair | compatible / challenging | ป้ายความเข้ากัน |
|---|---|---|---|---|
| POST /test/submit | `mbtiType` | `goldenPairType` | — | — |
| GET /results/{resultId} | `mbtiType` | `goldenPair` | `compatibleTypes[]`, `challengingTypes[]` (string 4 ตัว) | — |
| GET /results | `mbtiType` (ต่อ item) | — | — | — |
| POST /results/{resultId}/claim | `mbtiType` | — | — | — |
| GET /share/{shareToken} | `mbtiType` | `goldenPair` | — | — |
| GET /share/{shareToken}/compare | `myType` และ `theirType` | — | — | `label` (ตัวพิมพ์ใหญ่ `COMPATIBLE`/`CHALLENGING` ฯลฯ) |

ชื่อที่ใช้ภายใน (ไม่อยู่ใน response) สำหรับแนวคิดเดียวกัน [อ่านจากโค้ด]:
- ฐานข้อมูล: `type_code`, `other_type`, `golden_pair_type`, `mbti_type`, `kind` ค่า `compatible`/`challenging` ตัวพิมพ์เล็ก (`src/assessment/repositories/schema.ts:19-34,90-107`)
- TS ภายใน: `goldenPairType` (repository ของ submit `submit-test.repository.ts:14`, `get-result.repository.ts:17`), `goldenPair` (`TypePairFacts` `compatibility-label.ts:20`, `SharedResultData` `public/index.ts:32`, repo `type-pair-facts.repository.ts:13`, `shared-result.repository.ts:19`), `otherType`+`kind` ในแคช (`compatibility-cache.ts:24-29`)

### 2.3 รูปแบบของ description
| endpoint | มี `description` | รูปแบบที่ส่ง |
|---|---|---|
| POST /test/submit | ใช่ (`character.description`) | string เดียว ตามที่เก็บ (seed เก็บเป็น `"<tagline>\n\n<body>"`) ไม่แยก [อ่านจากโค้ด: `submit-test.services.ts:69` ส่ง `matched.description` ตรงๆ; รูปแบบ seed: `src/assessment/repositories/seed-data.ts` `CHARACTERS`] |
| GET /results/{resultId} | ใช่ | string เดียว ตามที่เก็บ ไม่แยก (`get-result.services.ts:82-86`) |
| GET /share/{shareToken} | ใช่ | string เดียว ตามที่เก็บ ไม่แยก (`shared-result-view.ts:18-22`) |
| GET /results, claim | ไม่มี | — |
| compare, POST /share | ไม่มี | — |
- Zod ของ `description` ทุกที่เป็น `z.string()` ไม่มีข้อความในสคีมาหรือ OpenAPI บอกรูปแบบ `\n\n` [อ่านจากโค้ด: `get-result.schema.ts:25-29`, `submit-test.schema.ts:68-73`, `view-share.schema.ts:14-18`]
- ไม่มี endpoint ที่ส่ง tagline กับ body แยกฟิลด์ [อ่านจากโค้ด]

### 2.4 ฟิลด์ที่มีใน endpoint หนึ่งแต่ไม่มีใน endpoint ที่เทียบกันได้
| ฟิลด์ | มีที่ | ไม่มีที่ |
|---|---|---|
| `breakdown` | submit, get-by-id | list, claim, share view, compare |
| `compatibleTypes` / `challengingTypes` | get-by-id | submit, share view, list, claim |
| `goldenPair*` | submit (`goldenPairType`), get-by-id, share view (`goldenPair`) | list, claim |
| `house` | submit (ใน `character`), get-by-id, share view (ระดับบน) | list, claim |
| `character.description` | submit, get-by-id, share view | list, claim |
| `character.house` | submit | get-by-id, share view (ใช้ `house` ระดับบนแทน) |
| `resultId` / `id` | submit (`resultId`), list item (`id`), claim (`id`) | get-by-id (id อยู่ใน path เท่านั้น), share view (ตั้งใจไม่มี) |
| `createdAt` | list item, claim | submit, get-by-id, share view |
| `guestToken` | submit (nullable) | ทุกตัวอื่น |
| ชื่อ key ของ id ผล | submit `resultId` · list/claim `id` | — |

### 2.5 ที่มาของข้อมูลตัวละคร (join) ต่างกัน [อ่านจากโค้ด]
| endpoint | join ตัวละครด้วย | ไฟล์ |
|---|---|---|
| POST /test/submit | `character.mbti_type = mbti_type_info.type_code` (ตัวละครที่ seed ให้ type นั้น) | `submit-test.repository.ts:16-18` |
| GET /results/{resultId} | `character.id = test_result.matched_character_id` | `get-result.repository.ts:24` |
| GET /share/{shareToken} | `character.id = test_result.matched_character_id` | `shared-result.repository.ts:24` |
| GET /results, claim | `character.id = test_result.matched_character_id` | `list-results.repository.ts:24`, `claim-result.repository.ts:48` |

---

## 3) จุดซ้ำของโค้ดที่ประกอบ object ตัวละคร/บ้าน

### 3.1 Zod schema ของ `character` เขียนแยกกัน 4 ที่ [อ่านจากโค้ด]
| ไฟล์:บรรทัด | ฟิลด์ใน object |
|---|---|
| `src/assessment/schema/get-result.schema.ts:25-29` | `name`, `imageUrl`, `description` |
| `src/assessment/schema/submit-test.schema.ts:68-73` | `name`, `house`, `imageUrl`, `description` |
| `src/sharing/schema/view-share.schema.ts:14-18` | `name`, `imageUrl`, `description` |
| `src/assessment/schema/list-results.schema.ts:9-12` | `name`, `imageUrl` |

### 3.2 ชนิด TypeScript ที่ซ้ำกับ Zod / ซ้ำกันเอง [อ่านจากโค้ด]
| ชนิด | ไฟล์:บรรทัด |
|---|---|
| `GetResultResponse` (TS) | `src/assessment/services/get-result.services.ts:15-23` |
| `SubmitTestResult` | `src/assessment/services/submit-test.services.ts:9-21` |
| `ResultListItem`, `ResultListItemRow` | `src/assessment/services/list-results.services.ts:5-19` |
| `SharedResultData` (Assessment public) | `src/assessment/public/index.ts:28-33` |
| `SharedResultView` (Sharing ACL) | `src/sharing/acl/shared-result-view.ts:4-9` (รูปทรงเหมือน `SharedResultData` ทุกฟิลด์) |
| `CompareShareResponse` (TS) | `src/sharing/services/compare-share.services.ts:19-23` (`label` เป็นชนิด `CompatibilityLabel`) ส่วน Zod `label` เป็น string (`compare-share.schema.ts:29`) |

### 3.3 จุดที่ประกอบ object `character` / `house` / `goldenPair` [อ่านจากโค้ด]
| จุด | ไฟล์:บรรทัด | หมายเหตุ |
|---|---|---|
| `getResult` | `get-result.services.ts:80-98` (`character` `:82-86`, `house` `:87`, `goldenPair` `:88`) | map จากคอลัมน์แบน `characterName`/`characterImageUrl`/`characterDescription`/`house`/`goldenPairType` |
| `submitTest` | `submit-test.services.ts:61-73` (`character` `:65-70`, `goldenPairType` `:71`) | map จากคอลัมน์แบน `name`/`house`/`imageUrl`/`description` |
| `toSharedResultView` | `shared-result-view.ts:16-27` (`character` `:18-22`) | ประกอบใหม่ทีละฟิลด์จาก `SharedResultData` |
| `findSharedResultById` | `shared-result.repository.ts:12-17` | ประกอบ `character { ... }` ซ้อนใน SELECT ก่อนถึง ACL (ประกอบสองชั้น: repository แล้ว ACL) |
| `toResultListItem` | `list-results.services.ts:22-27` (`character` `:25`) | ฟังก์ชันเดียวใช้ร่วม list (`:49`) และ claim (`claim-result.services.ts:30`) |

### 3.4 Query ที่ join `character` (และ `mbti_type_info`) แยกกัน [อ่านจากโค้ด]
| ไฟล์:บรรทัด | เลือกฟิลด์ตัวละคร/บ้าน |
|---|---|
| `get-result.repository.ts:6-28` | name, imageUrl, description (character) + house, goldenPairType (type info) |
| `submit-test.repository.ts:6-20` | name, imageUrl, description (character) + house, goldenPairType (type info) |
| `shared-result.repository.ts:9-28` | name, imageUrl, description + house, goldenPair (alias ต่างจากสองตัวบน) |
| `list-results.repository.ts:10-29` | name, imageUrl เท่านั้น (ไม่ join `mbti_type_info`) |
| `claim-result.repository.ts:38-51` | name, imageUrl เท่านั้น (ไม่ join `mbti_type_info`) |

### 3.5 ที่นิยามครั้งเดียวและใช้ร่วม [อ่านจากโค้ด]
- `BreakdownSchema` + `toBreakdown` (ข้อ 1.9)
- `ResultListItem` (Zod + `toResultListItem`) ใช้ร่วม list และ claim
- `COMPATIBILITY_LABELS` (`compatibility-label.ts:9-15`) ใช้สร้าง enum ของ `label` (`compare-share.schema.ts:29`)
- กฎความเป็นเจ้าของ `isOwner` (`get-result.services.ts:45-51`) ใช้ร่วม get-by-id และ Sharing ผ่าน `public/`

---

## 4) ผู้บริโภค (consumer) ของ response เหล่านี้ภายใน repo

- **ไม่มี frontend ใน repo นี้** [อ่านจากโค้ด]: ไฟล์ที่ track ใน git นอก `server/` และ `.scratch/` มีแค่เอกสาร/config (`.claude/`, `DESIGN.md`, `docs/`, `.editorconfig`, `.gitattributes`); `package.json` มีแค่ `server/package.json`
- เอกสารที่พูดถึง frontend (เป็นแผน ไม่ใช่โค้ด): `docs/adr/002-tech-stack.md:12` ระบุ Next.js + TanStack Query; `docs/adr/006-sharing-share-link-and-compare.md:98` ระบุให้ frontend ประกอบ URL แชร์เอง
- ผู้เรียกในโค้ดที่เป็น runtime: หน้าทดสอบ dev `src/identity/dev/auth-test-page.ts:40,49,52` เรียกเฉพาะ `/api/auth/sign-in/social`, `/api/auth/get-session`, `/api/auth/sign-out` (ไม่เรียก endpoint ในรายงานนี้)
- Scalar (`/scalar`, `src/dev.ts:16`) อ่าน OpenAPI จาก `/doc` เพื่อแสดงเอกสาร (dev เท่านั้น)
- ผู้บริโภคภายในที่เป็นโค้ด: เทสของแต่ละ endpoint (ระบุในข้อ 1); `src/sharing/` อ่านข้อมูล Assessment ผ่าน `src/assessment/public/index.ts` เท่านั้น (`SharedResultData`, `findTypePairFacts`, `findOwnedResult`)

---

## 5) สิ่งที่ยังไม่รู้

1. **ผู้บริโภคจริงภายนอก repo [ไม่รู้]:** ไม่มี frontend/โค้ดฝั่ง client ใน repo จึงไม่รู้ว่ามีแอปอื่น (เช่น Next.js ตาม ADR-002) ที่เรียก endpoint เหล่านี้แล้วหรือยัง ใช้ฟิลด์ใด หรือ parse `description` อย่างไร
2. **OpenAPI document ที่ generate จริง [ไม่ได้ตรวจ]:** ไม่ได้รัน `/doc` หรือ `getOpenAPIDocument` ผลในข้อ "อยู่ใน OpenAPI" มาจาก `createRoute` และชื่อเทสที่ตรวจเอกสาร ไม่ได้เห็นไฟล์ spec ที่ออกมา
3. **Response ถูกตรวจกับ Zod ตอนรันหรือไม่ [วิเคราะห์ ยังไม่ทดสอบ]:** ไม่พบโค้ด parse response ใน controller แต่ไม่ได้ทดลองว่า `c.json` ของ `@hono/zod-openapi` ตรวจ runtime หรือแค่ชนิดตอน compile
4. **`createShare` service [ไม่ได้อ่าน]:** ไม่ได้เปิด `src/sharing/services/create-share.services.ts`; รูปทรง `{ shareToken }` ยืนยันจาก controller (`create-share.controllers.ts:98-99`), schema และเทส
5. **ลำดับของ `compatibleTypes`/`challengingTypes` เมื่อมาจากแคช [วิเคราะห์ ยังไม่ทดสอบ]:** repository เรียงตาม `other_type` (`get-result.repository.ts:39`) และ service กรองตามลำดับเดิม ไม่ได้ตรวจว่าค่าในแคชคงลำดับเดียวกันเสมอ
6. **ตัวเลขช่วงของ `breakdown` ในกรณีขอบ [ไม่ได้ตรวจ]:** รายงานนี้ไม่ได้ตรวจสูตรคะแนน (อยู่นอกขอบเขต) ใช้ตามสคีมา int 0-100
7. **Route อื่นที่อาจเพิ่มภายหลัง [ไม่รู้]:** ตรวจ `createApp` และ `dev.ts` เท่านั้น ไม่พบ entry สำหรับ Cloudflare Workers ใน repo (`src/dev.ts:8` ระบุว่ายังไม่ใช่ Workers entry) จึงไม่รู้ว่าจะมี route เพิ่มตอน deploy หรือไม่
8. **Response ของ error (400/401/404/500) ไม่ได้ทำตาราง:** อยู่นอกขอบเขตคำสั่งนี้ (เน้นข้อมูล type/ตัวละคร/บ้าน/ความเข้ากัน/breakdown)
9. **Better Auth `/api/auth/*` [ไม่ได้ตรวจเนื้อหา]:** อยู่นอก OpenAPI และไม่คืนข้อมูล MBTI ตามที่อ่านจาก `app.ts:27` และหน้าทดสอบ แต่ไม่ได้ตรวจ response ของ Better Auth โดยตรง
10. **ไม่ได้รันเทสและไม่ได้ต่อฐานข้อมูล:** ทุกข้อมาจากการอ่านโค้ดและเทสเท่านั้น ไม่ได้ยืนยันว่าเทสที่อ้างถึงเขียวในขณะนี้
