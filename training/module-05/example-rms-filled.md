# ตัวอย่างที่กรอกแล้ว — Request Management System (RMS)

> **สำหรับผู้สอน** — แจกหลังจบ Workshop เท่านั้น · โครงเดียวกับ [worksheet.md](worksheet.md)
> ทุกข้ออ้างตรวจกับโค้ดใน repo นี้ (อ้าง path ไว้ในวงเล็บ) — ข้อที่ไม่ได้ตรวจเขียนว่า **"ยังไม่ได้ตรวจ"**
> ขอบเขต: โค้ดใน `apps/` + `docker-compose.yml` ตามที่อยู่ใน repo · ไม่รวม reverse proxy / firewall / server จริง (ไม่มีใน repo)
> **สมมติฐาน:** ถ้านำไป deploy จะใช้ `docker-compose.yml` และค่าจาก `.env.example` เป็นจุดเริ่ม (compose ระบุว่าเป็น local training environment — การ "เอาไปใช้ต่อทั้งอย่างนั้น" คือสิ่งที่ Threat model ต้องคิดเผื่อ)

**ทีม:** ผู้สอน **ระบบ:** RMS (training demo) **วันที่:** Day 2 · **สมาชิก:** ผู้สอน (Dev + Owner)

## ① System sketch

```text
 Untrusted (อุปกรณ์ผู้ใช้ / เครือข่าย) ┆ Web server          ┆ API server                 ┆ Database
                                    ┆                     ┆                            ┆
 [Browser] ── cookie ───────────────┼─▶ [Next.js BFF]  ───┼─ Bearer JWT ─▶ [NestJS API] ┼─ Prisma ─▶ (PostgreSQL)
   EP1–EP5                          ┆   :3000 allowlist   ┆   :4000  Guards (JWT+Role) ┆   :5432
                                    ┆                     ┆                            ┆
 [Flutter app] ── Bearer JWT ───────┼─────────────────────┼──────────▶ (API ตรง, EP6)   ┆
 [ใครก็ได้ที่เข้าถึง host] ──────────┼─────────────────────┼──────────▶ /api/docs (EP6) ┆
 [ใครก็ได้ที่เข้าถึง host] ──────────┼─────────────────────┼────────────────────────────┼─▶ :5432 ตรง (EP9)
                                    ┆                     ┆          │                 ┆
                                    ┆                     ┆          └─ POST request.reviewed ─▶ [External webhook] (EP7)
 ┆ = Trust boundary
```

## ② Entry points

| EP# | Entry point (ประเภท + path) | Who can reach it | Data (เข้า → ออก) | Trust boundary crossed |
|---|---|---|---|---|
| EP1 | **Web Form** Login → BFF `POST /api/auth/login` → API `POST /api/auth/login` (`apps/web/src/app/api/auth/login/route.ts`, `apps/api/src/auth/auth.controller.ts`) | Anonymous (`@Public()`) | email ≤ 254, password ≤ 128 (`auth/dto/login.dto.ts`) → JWT ใส่ httpOnly cookie | Device → Web → API → DB |
| EP2 | **Web Form** New request → `POST /api/requests` | Logged-in, role `USER` เท่านั้น (`@Roles(Role.USER)` ใน `requests.controller.ts`) | title ≤ 150, description ≤ 2000 (`requests/domain/request.rules.ts`) → คำร้องใหม่ | Device → Web → API → DB |
| EP3 | **Query Parameter** `GET /api/requests?page&pageSize&status&search&sort` | Logged-in (USER เห็นของตัวเอง, ADMIN เห็นทั้งหมด — `requestScopeFor()` ใน `requests/domain/request.permissions.ts`) | pageSize ≤ 100, search ≤ 100, status/sort เป็น enum (`requests/dto/list-requests-query.dto.ts`) → รายการคำร้อง + ชื่อ/email ผู้สร้าง | Device → Web → API → DB |
| EP4 | **API path param** `GET /api/requests/:id`, `POST /api/requests/:id/approve`, `POST /api/requests/:id/reject` (+ Web Form เหตุผล reject ≤ 500) | Logged-in; detail = owner/ADMIN, approve/reject = ADMIN (`requests.controller.ts`, `requests.service.ts`) | id (ParseIdPipe), reason → คำร้อง + สถานะใหม่ | Device → Web → API → DB |
| EP5 | **API** `GET /api/auth/me`, `GET /api/dashboard/summary` | Logged-in | — → profile, ยอดคำร้องตาม scope | Device → Web → API → DB |
| EP6 | **API ตรง** port 4000: ทุก route ข้างบน + Flutter app + `GET /api/health` (Public) + **Swagger `/api/docs`, `/api/docs-json`** | ใครก็ได้ที่เข้าถึง host:4000 (`docker-compose.yml` publish `${API_PORT:-4000}:4000`); Swagger ไม่ผ่าน guard | header `Authorization`, `X-Request-Id`, JSON body ≤ 50kb (`app.setup.ts`) → ทุกอย่างที่ API คืน + แผนที่ API ทั้งหมด | Device/Network → API (ข้าม BFF allowlist) |
| EP7 | **Webhook (outbound)** `POST request.reviewed` ไป `REVIEW_WEBHOOK_URL` (`notifications/review-notifier.ts`) | ระบบภายนอกที่ตั้งใน config (ว่าง = ปิด) | → code, title, rejectionReason, email ผู้ตรวจและผู้สร้าง | API → External |
| EP8 | **File Upload** | **ไม่มี** — ไม่พบ multer / `FileInterceptor` / multipart ใน `apps/api/src`; body parser รับเฉพาะ JSON 50kb (`app.setup.ts`) · BFF ส่งต่อเป็น text/JSON | — | — |
| EP9 | **Ops: PostgreSQL** port 5432 | ใครก็ได้ที่เข้าถึง host:5432 (`docker-compose.yml` publish `${POSTGRES_PORT:-5432}:5432` บนทุก interface) + รู้ user/password | SQL → ข้อมูลทั้งหมดรวม `password_hash` | Network → DB (ข้าม API ทั้งหมด) |

Webhook **inbound**: ไม่มี — API ไม่มี endpoint ที่รับ callback จากระบบอื่น

## ③ Sensitive data

| Asset | เก็บที่ไหน | ทางเข้าถึง |
|---|---|---|
| Password hash (bcrypt, rounds 10 — `auth/password-hasher.ts`) | ตาราง `users.password_hash` (`prisma/schema.prisma`) | API อ่านเฉพาะตอน login (`findByEmailWithPassword` ใน `users/users.repository.ts`), ไม่เคยคืนใน response (`publicUserSelect`) · **EP9 DB port** · backup DB (ไม่มีใน repo) |
| JWT access token | Web: httpOnly cookie (`apps/web/src/lib/backend.ts`) · Mobile: `flutter_secure_storage` (`apps/mobile/lib/core/storage/token_storage.dart`) · Swagger UI: `persistAuthorization: true` (`swagger.ts`) → swagger-ui เก็บไว้ใน `localStorage` ของ browser | ขโมย cookie ผ่าน HTTP ถ้า `COOKIE_SECURE=false` (ค่า default ใน `docker-compose.yml`) · เครื่องที่ใช้ Swagger ร่วมกัน · Flutter **Web** ใช้ browser storage — **ยังไม่ได้ตรวจ** ว่าปลอดภัยเท่า mobile |
| ข้อมูลคำร้อง (title, description, rejection reason) + email ผู้ใช้ | ตาราง `requests` | EP3/EP4 (มี scope + 404 สำหรับของคนอื่น — `findVisibleRequest()` ใน `requests.service.ts`) · **EP7 webhook ส่ง title, reason, email ออกไปภายนอก** · **log**: request log เขียน `originalUrl` ทั้งเส้นรวม `?search=...` (`common/middleware/request-logger.middleware.ts`) · EP9 |
| `JWT_SECRET`, DB credential | `.env` / environment ของ container (`docker-compose.yml`) | ใครก็ตามที่อ่าน `.env`, `docker inspect`, GitLab CI variables · `.env.example` มีค่าตัวอย่างที่รู้กันทั่วไป (ตรวจความยาว JWT_SECRET ≥ 32 แต่ไม่ได้ตรวจว่าไม่ใช่ค่าตัวอย่าง — `config/env.validation.ts`) |

## ④ STRIDE checklist

| EP# | S | T | R | I | D | E | ภัยที่คิดว่าเกิดได้ |
|---|---|---|---|---|---|---|---|
| EP1 Login | ✓ | | | | ✓ | | เดารหัสผ่าน (brute force) · ยิง login ผิดจนโควตาของ IP web server เต็ม → ทุกคนที่ login ผ่านเว็บโดนบล็อก 1 นาที |
| EP2 New request | | | | | | | Mass assignment ถูกกันแล้ว (`whitelist` + `forbidNonWhitelisted` ใน `common/validation/validation.ts`) · XSS: React escape เอง — ไม่พบช่องที่เหลือ |
| EP3 Query param | | | ✓ | ✓ | ✓ | | `search` ถูกเขียนลง log (I/R) · `search` ใช้ `contains … mode: 'insensitive'` บน title/description โดยไม่มี index ที่ช่วย (`requests.repository.ts`, `prisma/schema.prisma`) + ไม่มี rate limit นอก login → ยิงซ้ำ ๆ ทำให้ DB ช้า |
| EP4 :id / review | | | | | | ✓ | Demoted admin ยัง approve ได้จน token หมดอายุ — `RolesGuard` และ `review()` เชื่อ `role` ใน token (`common/auth/roles.guard.ts`, `requests.service.ts`) · IDOR ถูกกันแล้ว (404) |
| EP5 me / dashboard | | | | | | | `getProfile` อ่าน user จาก DB ใหม่ (`auth.service.ts`) · dashboard ใช้ scope เดียวกัน — ไม่พบ |
| EP6 API ตรง + Swagger | ✓ | | | ✓ | ✓ | | Swagger เปิดเป็นค่า default (`SWAGGER_ENABLED = true` ใน `config/env.validation.ts`, `${SWAGGER_ENABLED:-true}` ใน compose แม้ตั้ง `NODE_ENV: production`) → ใครก็เห็นแผนที่ API รวม route ADMIN · BFF allowlist ไม่ใช่ security boundary เพราะเรียก :4000 ตรงได้ · token ค้างใน localStorage ของ Swagger UI |
| EP7 Webhook out | ✓ | | | ✓ | | | ผู้รับตรวจไม่ได้ว่ามาจาก RMS จริง (ไม่มี signature/HMAC header — `review-notifier.ts`, `common/http/http-client.ts`) · ส่ง email + เหตุผลปฏิเสธให้ระบบภายนอก · SSRF จากผู้ใช้: **ไม่มี** (URL มาจาก env เท่านั้น + `redirect: 'error'` + timeout 3s) |
| EP8 File upload | | | | | | | ไม่มี Entry point นี้ |
| EP9 DB port | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | เข้าถึงฐานข้อมูลตรง = ข้าม control ทุกชั้นของ API · password ตัวอย่างใน `.env.example` |

## ⑤ Risk scoring

| R# | ภัย | EP# | STRIDE | Control ที่มีอยู่ | L | I | Score |
|---|---|---|---|---|---|---|---|
| R1 | คนในเครือข่ายเดียวกับ host ต่อ PostgreSQL :5432 ตรงด้วย credential ตัวอย่าง/ที่หลุด แล้วอ่าน/แก้ข้อมูลทั้งหมด | EP9 | ทุกตัว | ต้องรู้ password (มาจาก `.env`) · ไม่มีการจำกัด bind address ใน compose | 2 | 3 | **6** |
| R2 | ใครก็ได้เปิด `/api/docs` เห็น route + schema ทั้งหมด (รวม ADMIN) แล้วเรียก API :4000 ตรงโดยไม่ผ่าน BFF allowlist | EP6 | I, S | ทุก route ยังต้องมี JWT (`JwtAuthGuard` global) · ปิดได้ด้วย `SWAGGER_ENABLED=false` แต่ **default = true** | 3 | 2 | **6** |
| R3 | Attacker ยิง login ผิด ≥ 20 ครั้ง/นาทีผ่านเว็บ → ผู้ใช้เว็บ**ทุกคน**ได้ 429 เพราะ API เห็นทุกคนเป็น IP ของ web server (ThrottlerGuard ใช้ `req.ip`, ไม่ได้ตั้ง `trust proxy`, BFF ไม่ส่ง `X-Forwarded-For`) · กลับกัน ยิงตรง :4000 จากหลาย IP เลี่ยง limit ได้ และ limit อยู่ใน memory ของแต่ละ instance | EP1, EP6 | D, S | `ThrottlerModule` 20 ครั้ง/นาที/IP เฉพาะ login (`auth.module.ts`, `auth.controller.ts`) · bcrypt ทำให้เดาช้า · ข้อความ error เดียวกัน | 3 | 2 | **6** |
| R4 | Session cookie ไม่มี flag `Secure` ถ้าลืมตั้ง `COOKIE_SECURE=true` + เว็บไม่ส่ง HSTS (`next.config.ts` ไม่มี `Strict-Transport-Security`) → คนใน Wi-Fi เดียวกันดัก cookie ADMIN ได้ | EP1 | S, I | httpOnly + SameSite=Lax · ต้องมีทั้ง config ผิด + attacker อยู่ในเครือข่าย | 1 | 3 | 3 |
| R5 | Token ที่ถูกขโมย/ของ admin ที่ถูกลดสิทธิ์ ใช้ได้จนหมดอายุ (default 3600s, ตั้งได้สูงสุด 86400s — `config/env.validation.ts`) · logout ลบแค่ cookie (`apps/web/src/app/api/auth/logout/route.ts`) · ไม่มี revocation list | EP4, EP6 | S, E | Token อายุสั้นโดย default · ยังไม่มี API เปลี่ยน role (ต้องแก้ใน DB) | 1 | 3 | 3 |
| R6 | ผู้ใช้ที่ Login แล้วยิง `?search=` ซ้ำ ๆ ทำให้ DB ช้า (ILIKE ไม่มี index ช่วย, ไม่มี rate limit นอก login) | EP3 | D | search ≤ 100 ตัวอักษร, pageSize ≤ 100 · Docker resource limit (`docker-compose.yml`) | 2 | 2 | 4 |
| R7 | สืบย้อนเหตุการณ์ไม่ได้/ข้อมูลรั่วผ่าน log: log อยู่แค่ stdout ของ container, ไม่มี audit table, URL รวม `search` และ email ของ login ที่ผิดถูกเขียนลง log | EP1, EP3, EP4 | R, I | log login/review + `x-request-id` (`request-logger.middleware.ts`, `auth.service.ts`, `requests.service.ts`) · ฟิลด์ `reviewedById`/`reviewedAt` ใน DB | 2 | 2 | 4 |
| R8 | ระบบปลายทางของ webhook รับ event ปลอมได้ (ไม่มี signature) และได้ email ของผู้ใช้ไป | EP7 | S, I | URL มาจาก config เท่านั้น, `redirect: 'error'`, timeout 3s, webhook ล้มไม่ทำให้ review ล้ม | 1 | 2 | 2 |
| — | File upload: ไม่มีวันนี้ — **ถ้าจะเพิ่ม "แนบไฟล์" ต้องทำ Threat model ใหม่** (type/size, ที่เก็บ, URL เดาได้, malware) | EP8 | — | — | — | — | N/A |

คะแนนเท่ากัน 3 ข้อ (6) → จัดลำดับด้วยกฎ tie-break: R1 Impact 3 ขึ้นก่อน · R2 กับ R3 Impact เท่ากันและไม่ต้อง Login ทั้งคู่ → R2 แก้ถูกกว่า (env 1 ตัว) จึงมาก่อน R3

## ⑥ Top 3

| Top | R# | ความเสี่ยง | Score | OWASP Top 10:2025 | Owner | Next step | Module 6 challenge that matches *(เติมตอน Wrap-up Module 6)* |
|---|---|---|---|---|---|---|---|
| **T1** | R1 | PostgreSQL :5432 publish บนทุก interface ของ host → ข้าม API ไปอ่าน/แก้ข้อมูลได้ถ้ารู้ password | 6 | A02 Security Misconfiguration | Ops / DevOps | ลบ `ports:` ของ postgres ใน compose สำหรับ production หรือ bind `127.0.0.1:5432:5432` · password ใหม่ที่ไม่ใช่ค่าตัวอย่าง · ตรวจ firewall | |
| **T2** | R2 | Swagger `/api/docs` + API :4000 เปิดให้ทุกคนโดย default → ได้แผนที่ API ครบ และข้าม BFF allowlist | 6 | A02 Security Misconfiguration | Backend lead | `SWAGGER_ENABLED=false` ใน production (หรือเปลี่ยน default ใน `env.validation.ts` เป็น `false` เมื่อ `NODE_ENV=production`) · เพิ่ม e2e test: production config → `/api/docs` = 404 | |
| **T3** | R3 | Login rate limit นับตาม IP ที่ API เห็น → ผ่าน BFF ทุกคนใช้โควตาเดียวกัน (ล็อกทุกคนได้) และเลี่ยงได้เมื่อยิงตรงจากหลาย IP | 6 | A07 Authentication Failures | Backend + Web dev | BFF ส่ง IP ผู้ใช้ (`X-Forwarded-For`) + API ตั้ง `trust proxy` เฉพาะจาก BFF · เพิ่ม limit ต่อบัญชี (email) · ใช้ shared storage (เช่น Redis) เมื่อ scale หลาย instance | |

ข้อที่ 4 ที่ทีมควรคุยต่อ: R6/R7 (Score 4) — rate limit ทั้ง API และ audit log แบบถาวร

## ภาคผนวก — สำหรับ Wrap-up Module 6

ตัวเลือก Juice Shop Challenge ที่น่าจะตรงกับ Top 3 ของ RMS (**ผู้สมัคร** — ต้องตรวจชื่อกับ Score Board ของ Juice Shop version ที่ใช้จริง ผู้จัดทำไม่ได้รัน Juice Shop ตรวจในรอบนี้):

| Top | ประเด็น | Challenge ที่น่าจะตรง (ตรวจก่อนใช้) |
|---|---|---|
| T1 | ช่องทาง Ops/ข้อมูลเปิดโดยไม่ตั้งใจ | "Exposed Metrics", "Confidential Document" |
| T2 | เอกสาร/endpoint ที่ไม่ควรเปิดสาธารณะ, error เปิดเผยข้อมูล | "Error Handling", "Score Board" (หา route ที่ซ่อนจาก JavaScript ฝั่ง client) |
| T3 | Login ไม่มีการจำกัดการเดา / rate limit เลี่ยงได้ | "Password Strength", "CAPTCHA Bypass" |

## ข้อเท็จจริงที่ตรวจแล้ว (สรุปสำหรับผู้สอน)

| ข้ออ้าง | ไฟล์ |
|---|---|
| Swagger default เปิด และไม่ผ่าน guard; path `api/docs` + `api/docs-json`; `persistAuthorization: true` | `apps/api/src/config/env.validation.ts`, `apps/api/src/app.setup.ts`, `apps/api/src/swagger.ts`, `docker-compose.yml` |
| Throttler ใช้เฉพาะ route login, 20/นาที/IP, tracker = `req.ip`, ไม่มี `trust proxy` | `apps/api/src/auth/auth.module.ts`, `apps/api/src/auth/auth.controller.ts`, `apps/api/node_modules/@nestjs/throttler/dist/throttler.guard.js` (`getTracker`) |
| BFF ส่งต่อแค่ `Content-Type` / `Authorization` ไม่ส่ง IP ผู้ใช้ | `apps/web/src/app/api/auth/login/route.ts`, `apps/web/src/app/api/[...path]/route.ts` |
| Port 4000 และ 5432 ถูก publish บน host | `docker-compose.yml` |
| JWT HS256 pin algorithm/issuer/audience, อายุ 60–86400s (default 3600), logout ลบ cookie อย่างเดียว | `apps/api/src/auth/auth.module.ts`, `apps/api/src/config/env.validation.ts`, `apps/web/src/app/api/auth/logout/route.ts` |
| Role ใช้จาก token (ไม่อ่าน DB ซ้ำ) ใน guard และ service | `apps/api/src/common/auth/roles.guard.ts`, `apps/api/src/requests/requests.service.ts` |
| Webhook: URL จาก env, `redirect: 'error'`, timeout 3s, ไม่มี signature, payload มี email | `apps/api/src/notifications/review-notifier.ts`, `apps/api/src/common/http/http-client.ts` |
| ไม่มี File upload | ค้น `multer`, `FileInterceptor`, `upload` ใน `apps/api/src` ไม่พบ · `app.setup.ts` ใช้ JSON body parser 50kb |
| Request log เขียน `originalUrl` (รวม query string) · login ผิด log email | `apps/api/src/common/middleware/request-logger.middleware.ts`, `apps/api/src/auth/auth.service.ts` |
| Cookie: httpOnly, SameSite=Lax, Secure ตาม `COOKIE_SECURE` (default `false` ใน compose) · web ไม่มี HSTS | `apps/web/src/lib/backend.ts`, `docker-compose.yml`, `apps/web/next.config.ts` |
| Search ใช้ `contains` + `insensitive`; index มีแค่ `createdById/status/createdAt` | `apps/api/src/requests/requests.repository.ts`, `apps/api/prisma/schema.prisma` |

**ยังไม่ได้ตรวจ:** พฤติกรรม `flutter_secure_storage` บน Flutter Web · การตั้งค่า reverse proxy/HTTPS/firewall ของ server จริง (ไม่อยู่ใน repo) · ชื่อ Challenge ของ Juice Shop · Supply chain (A03) — ดู Module 7 (SCA/Trivy)
