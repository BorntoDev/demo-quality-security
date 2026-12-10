# Module 6 — Application Security (Hands-on Hacking Lab)

Module นี้เป็น **lab โจมตีจริง** บน **OWASP Juice Shop** (ไม่ได้สร้าง custom vulnerable app)
เพื่อให้ผู้เรียนเห็นช่องโหว่ OWASP Top 10 ด้วยตัวเอง แล้วเชื่อมโยงกลับไปที่ **secure baseline** ของ RMS
(ตารางด้านล่าง) และต่อยอดไปที่การ detect/regress ใน **Module 7**

> Decision: ใช้ Juice Shop เป็น target เพราะเป็น intentionally-vulnerable app ที่ maintained โดย OWASP,
> มี Score Board ติดตามความคืบหน้า และมี companion guide "Pwning OWASP Juice Shop" ให้อ้างอิง —
> ไม่ต้อง maintain โค้ดช่องโหว่เอง และแยกขาดจาก `apps/` ของ RMS โดยสิ้นเชิง

## ไฟล์ใน Module นี้

| ไฟล์ | เนื้อหา |
|---|---|
| [`docker-compose.juice-shop.yml`](docker-compose.juice-shop.yml) | รัน Juice Shop ที่ `127.0.0.1:3001`, `NODE_ENV=unsafe`, pin tag `v20.5.0` |
| [`instructor-guide.md`](instructor-guide.md) | timing รายนาที 2 ช่วง, setup/fallback, talking points, safety |
| [`1_case_broken_access_control.md`](1_case_broken_access_control.md) | Score Board, Admin Section, IDOR (View/Manipulate Basket) |
| [`2_case_authentication.md`](2_case_authentication.md) | Login via SQLi (Admin/Jim/Bender), Password Strength |
| [`3_case_sessions_and_tokens.md`](3_case_sessions_and_tokens.md) | ตรวจ JWT/cookie ใน DevTools, Unsigned JWT (demo) |
| [`4_case_sql_injection.md`](4_case_sql_injection.md) | SQL Injection (login bypass, search error) |
| [`5_case_xss.md`](5_case_xss.md) | DOM XSS, Reflected XSS, API-only XSS |
| [`6_case_csrf_upload_misconfig.md`](6_case_csrf_upload_misconfig.md) | CSRF, File Upload (size/type), Deprecated Interface, Error Handling |
| [`answer-key.md`](answer-key.md) | **instructor-only** — payload/ขั้นตอนจริงที่ยืนยันบน 127.0.0.1:3001 + คำอธิบาย defense |
| [`wrap-up-owasp-m7-bridge.md`](wrap-up-owasp-m7-bridge.md) | ตารางสรุป challenge → OWASP Top 10:2025 → RMS control → Module 7 case |

## Base Application = Secure baseline (ค่าอ้างอิงเทียบกับ Juice Shop)

RMS (`apps/`) ใช้ secure coding practices ตามปกติ (ดูตาราง Controls ใน [Module 5](../module-05/README.md))
ใช้เป็น "ค่าอ้างอิง" — ช่องโหว่ที่เจอใน Juice Shop แต่ละตัว ให้ย้อนดูว่า RMS ป้องกันไว้อย่างไร

ตัวอย่างจุดที่ใช้สอน (OWASP Top 10):

| หัวข้อ | Secure implementation |
|---|---|
| Broken Access Control / IDOR | `canViewRequest()` + 404 (`apps/api/src/requests/requests.service.ts`) |
| Mass assignment | `forbidNonWhitelisted` — ส่ง `status: "APPROVED"` ตอนสร้าง → 400 |
| Injection | Prisma query (parameterized), ไม่มี raw SQL จาก input |
| Authentication failures | bcrypt, rate limit, ข้อความ error เดียวกัน, JWT algorithm pinning |
| Cryptographic failures | Secret จาก env + ตรวจความยาวขั้นต่ำ (`config/env.validation.ts`) |
| Security misconfiguration | Helmet, CORS allowlist, Swagger ปิดได้, error ไม่เปิดเผย stack trace |
| XSS | React escape โดยอัตโนมัติ, token อยู่ใน httpOnly cookie, ไม่ใช้ `dangerouslySetInnerHTML` |
| SSRF (outbound) | Webhook URL มาจาก config เท่านั้น, `redirect: 'error'`, timeout |
| Logging & monitoring | Request log + request id, log failed login (ไม่ log password) |

## กฎความปลอดภัยของ Lab

- ทดสอบได้เฉพาะ `http://127.0.0.1:3001` เท่านั้น — นี่คือ **authorised local training environment**
- ห้าม scan/attack ระบบจริง, เว็บของผู้อื่น หรือ production ใด ๆ — เทคนิคในห้องนี้ผิดกฎหมายถ้าใช้โดยไม่ได้รับอนุญาต
- Juice Shop เก็บ state ใน memory — `docker restart m6-juice-shop` เพื่อรีเซ็ต progress ให้กลุ่มถัดไป
