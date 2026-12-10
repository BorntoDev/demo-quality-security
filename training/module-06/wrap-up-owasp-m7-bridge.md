# Morning Wrap-up — OWASP Top 10 mapping + สะพานสู่ Module 7 (≈10 นาที)

สรุปช่องโหว่ที่เจาะใน Juice Shop → จัดหมวด **OWASP Top 10:2025** → RMS (secure baseline) ป้องกันอย่างไร →
Module 7 ใช้ test/scanner ตัวไหน **detect/regress** ช่องโหว่แบบเดียวกัน

## OWASP Top 10 — edition ที่ใช้

ใช้ **OWASP Top 10:2025** (ฉบับ released จริง — ตรวจจาก https://top10.owasp.org/2025/ เมื่อ 2026-12-10)

| รหัส | หมวด |
|---|---|
| A01:2025 | Broken Access Control (รวม SSRF เข้ามา) |
| A02:2025 | Security Misconfiguration |
| A03:2025 | Software Supply Chain Failures |
| A04:2025 | Cryptographic Failures |
| A05:2025 | Injection (**XSS อยู่ใต้หมวดนี้**) |
| A06:2025 | Insecure Design |
| A07:2025 | Authentication Failures |
| A08:2025 | Software or Data Integrity Failures |
| A09:2025 | Security Logging & Alerting Failures |
| A10:2025 | Mishandling of Exceptional Conditions (ใหม่) |

> **ข้อควรรู้:** Juice Shop ติด tag challenge ตามเลข **Top 10:2021** (เช่น A1/A3/A7:2021) — เวลาเทียบในห้องให้ map มาที่เลข 2025 ตามตารางนี้

## ตารางสะพาน: Juice Shop → OWASP 2025 → RMS → Module 7

| Juice Shop challenge | OWASP Top 10:2025 | RMS ป้องกันอย่างไร (ไฟล์) | Module 7 case ที่ detect/regress |
|---|---|---|---|
| Admin Section, Score Board | A01 Broken Access Control | server-side guard + RBAC, frontend guard เป็นแค่ UX — `apps/api/src/common/auth/` (`RolesGuard`), re-check ใน `requests.service.ts` | **Case 4** `[SEC-AUTHZ-01]` USER review → 403 (`access-control.e2e-spec.ts`) |
| View Basket (IDOR อ่าน) | A01 Broken Access Control | ownership check → ของคนอื่นตอบ **404** — `apps/api/src/requests/requests.service.ts` (`findVisibleRequest`) | **Case 4** `[SEC-AUTHZ-02]` request ของคนอื่น → 404 + list เห็นเฉพาะของตัวเอง |
| Manipulate Basket (IDOR เขียน + mass assignment) | A01 Broken Access Control | `forbidNonWhitelisted` บล็อก field แปลกปลอม (`status`, `createdById`) → 400 — `apps/api/src/common/validation/validation.ts` | **Case 4** `[SEC-INPUT-01]` mass assignment → 400 (`input-and-disclosure.e2e-spec.ts`) |
| Login Admin / Jim / Bender (SQLi) | A05 Injection | Prisma parameterized query — `apps/api/src/requests/requests.repository.ts` (ไม่มี raw SQL จาก input) | **Case 1** SAST Semgrep (รูปแบบ injection / raw query) · **Case 4** `[SEC-INPUT-02]` SQL ใน search เป็น plain text |
| Error Handling (SQLi → 500 เผย stack) | A05 Injection + A10 Mishandling of Exceptional Conditions | error handler กลาง ไม่ส่ง stack trace — `apps/api/src/common/filters/all-exceptions.filter.ts` | **Case 4** `[SEC-INFO-01]` single error format + ไม่มี stack ใน response |
| Password Strength (รหัสอ่อน, MD5 unsalted) | A07 Authentication Failures + A04 Cryptographic Failures | bcrypt + salt, rate limit, ข้อความ error เดียว — `apps/api/src/auth/`, `common/auth/jwt-auth.guard.ts` | **Case 4** `[SEC-AUTHN-03]` email/password ผิด ตอบ 401 ข้อความเดียวกัน |
| Unsigned JWT (`alg: none`) | A08 Software/Data Integrity Failures | pin algorithm `algorithms:['HS256']` + issuer/audience — `apps/api/src/auth/` (`AuthModule`) | **Case 4** `[SEC-AUTHN-02]` `alg:none`/foreign-secret/expired → 401 |
| ตรวจ token ใน localStorage / cookie attribute หาย | A02 Security Misconfiguration | token อยู่ใน httpOnly cookie ฝั่ง web, secure storage ฝั่ง mobile — `apps/web/src/lib/backend.ts` | **Case 2** DAST ZAP baseline (ตรวจ header/cookie runtime) |
| DOM / Reflected / API-only XSS | A05 Injection (XSS) | React escape อัตโนมัติ, ไม่ใช้ `dangerouslySetInnerHTML`, token ใน httpOnly cookie | **Case 2** DAST ZAP (CSP/headers runtime) — *หมายเหตุ:* RMS **ยังไม่ตั้ง CSP** บน Next.js → ZAP flag เป็น finding ใน Case 2 |
| CSRF (profile update ไม่มี token) | A01 Broken Access Control | BFF ตรวจ `Origin`/`Sec-Fetch-Site` + SameSite cookie — `apps/web/src/lib/backend.ts` | **Case 2** DAST ZAP (header/behaviour) |
| Upload Size / Upload Type / Deprecated Interface | A02 Security Misconfiguration | *RMS ไม่มี file-upload feature* — body size limit (`apps/api/src/app.setup.ts`) เป็น control ที่ใกล้เคียงที่สุด (จำกัดขนาด input) | **Case 3** SCA Trivy (dependency ของ parser/handler) — *mapping เชิงหลักการ, ไม่มี test ตรง* |
| (พื้นฐานทุกข้อ: library ที่มีช่องโหว่) | A03 Software Supply Chain Failures | pin version + scan — (ดู Module 7) | **Case 3** SCA Trivy (`trivy fs --scanners vuln`) |

> **เฉพาะ mapping ที่ยืนยันกับไฟล์จริงแล้ว** จึงอ้างชื่อ test ID — ID (`SEC-AUTHZ-01/02`, `SEC-INPUT-01/02`, `SEC-AUTHN-02/03`, `SEC-INFO-01`)
> มาจาก `apps/api/test/security/README.md` + `access-control.e2e-spec.ts` ที่อ่านจริง
> ส่วน Case 1 (Semgrep) / Case 2 (ZAP) / Case 3 (Trivy) เป็น scanner — จับ "รูปแบบ/พฤติกรรม" ไม่ใช่ test ต่อ challenge ตรง ๆ

## เทียบกับ Top-3 risk ของแต่ละทีม (จาก Module 5)

Module 5 (Threat Modeling) ให้แต่ละทีมทำ [Worksheet](../module-05/worksheet.md) — ข้อ ⑥ ตาราง **Top 3 (T1–T3)** มีคอลัมน์ OWASP Top 10:2025 และ **"Module 6 challenge that matches"** ไว้เติมตอนนี้ (ตัวอย่างที่เติมแล้ว: [example-rms-filled.md](../module-05/example-rms-filled.md))
ขั้น wrap-up ให้แต่ละทีม:

1. หยิบ **Top 3 (T1–T3)** จากข้อ ⑥ ของ Worksheet ทีมตัวเอง
2. เติมคอลัมน์ "Module 6 challenge that matches" ด้วย challenge ที่เพิ่งเจาะ (เช่น "EoP: USER review ได้" ↔ Admin Section/Manipulate Basket, "Info disclosure: อ่าน request คนอื่น" ↔ View Basket IDOR) — จับคู่ตามชื่อหมวด OWASP 2025 ในคอลัมน์ข้างกัน
3. ถามว่า RMS ป้องกัน risk นั้นไว้แล้วหรือยัง (ดูคอลัมน์กลางของตารางบน) และ **Module 7 case ไหน** จะ "กันไม่ให้ช่องโหว่กลับมา"
