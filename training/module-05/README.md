# Module 5 — Threat Modeling

ภาพรวมระบบสำหรับวิเคราะห์ Attack Surface (STRIDE / Data Flow Diagram)

## Workshop (30 นาที · Day 2 09:00–09:30)

| ไฟล์ | ใช้ทำอะไร |
|---|---|
| [instructor-guide.md](instructor-guide.md) | แผนการสอนรายนาที, STRIDE + ตัวอย่าง, OWASP Top 10 (2025 — ตรวจยืนยันก่อนสอน), Likelihood × Impact, Facilitation tips |
| [worksheet.md](worksheet.md) · [worksheet.html](worksheet.html) | Worksheet ของทีม (HTML = พิมพ์ A4 1 หน้า) — Top 3 (T1–T3) ใช้ต่อใน Wrap-up ของ Module 6 |
| [example-rms-filled.md](example-rms-filled.md) | ตัวอย่าง/เฉลยที่กรอกครบสำหรับ RMS อ้างอิงไฟล์โค้ดทุกข้อ — แจกหลังจบ Workshop |

## Data Flow Diagram

```mermaid
flowchart LR
  subgraph Internet["Untrusted: User devices"]
    B["Browser"]
    M["Flutter app"]
  end
  subgraph WebTier["Trust boundary: Web server"]
    W["Next.js BFF<br/>/api/* proxy<br/>httpOnly cookie"]
  end
  subgraph ApiTier["Trust boundary: API server"]
    A["NestJS API<br/>JWT + RBAC"]
  end
  subgraph DataTier["Trust boundary: Database"]
    D[("PostgreSQL")]
  end
  X["External webhook<br/>(optional)"]

  B -- "HTTPS + session cookie" --> W
  W -- "Bearer JWT" --> A
  M -- "Bearer JWT (secure storage)" --> A
  A -- "SQL via Prisma" --> D
  A -- "POST request.reviewed" --> X
```

## Assets
- บัญชีผู้ใช้ + password hash (`users.password_hash`)
- JWT access token (cookie ฝั่ง web, secure storage ฝั่ง mobile)
- ข้อมูลคำร้อง (title, description, rejection reason) และความถูกต้องของสถานะการอนุมัติ
- `JWT_SECRET`, credential ของฐานข้อมูล (`.env`)

## Entry points

| Endpoint | Auth | Role | Input |
|---|---|---|---|
| `POST /api/auth/login` | — (rate limited) | — | email, password |
| `GET /api/auth/me` | JWT | any | — |
| `GET /api/requests` | JWT | any (scope ตาม role) | page, pageSize, status, search, sort |
| `POST /api/requests` | JWT | USER | title, description |
| `GET /api/requests/:id` | JWT | owner / ADMIN | id |
| `POST /api/requests/:id/approve` | JWT | ADMIN | id |
| `POST /api/requests/:id/reject` | JWT | ADMIN | id, reason |
| `GET /api/dashboard/summary` | JWT | any | — |
| `GET /api/health` | — | — | — |
| `GET /api/docs` (Swagger) | — | — | ปิดได้ด้วย `SWAGGER_ENABLED=false` |
| Web BFF `POST /api/auth/login`, `/api/auth/logout`, `/api/[...path]` | cookie | — | proxy เฉพาะ route ใน allowlist |

## Controls ที่มีใน Base Application

| Threat (STRIDE) | Control | ตำแหน่ง |
|---|---|---|
| Spoofing | bcrypt hash, JWT HS256 + issuer/audience, pinned algorithm, ข้อความ login error เดียวกัน + constant-time path | `auth/`, `common/auth/jwt-auth.guard.ts` |
| Spoofing | Login rate limit ต่อ IP | `auth.module.ts` (`ThrottlerModule`) |
| Tampering | DTO validation + `whitelist` / `forbidNonWhitelisted` (กัน mass assignment) | `common/validation/validation.ts` |
| Tampering | Conditional update `WHERE status = 'PENDING'` (กัน race / review ซ้ำ) | `requests.repository.ts` |
| Repudiation | Request log + `x-request-id`, log การ login / review | `common/middleware/request-logger.middleware.ts`, services |
| Information disclosure | 404 สำหรับคำร้องของผู้อื่น, explicit response mapping, ไม่ส่ง stack trace | `requests.service.ts`, `request.mapper.ts`, `all-exceptions.filter.ts` |
| Information disclosure | httpOnly + SameSite cookie, Helmet headers, CORS allowlist | `apps/web/src/lib/backend.ts`, `app.setup.ts` |
| Denial of service | body size limit 50kb, pageSize ≤ 100, ParseIdPipe | `app.setup.ts`, DTOs |
| Elevation of privilege | Global `JwtAuthGuard` + `RolesGuard`, ตรวจซ้ำใน service | `auth.module.ts`, `requests.service.ts` |
| CSRF | SameSite=Lax + ตรวจ `Origin` / `Sec-Fetch-Site` ใน BFF | `apps/web/src/lib/backend.ts` |
| Open redirect | `safeRedirectPath()` หลัง login | `apps/web/src/features/auth/route-access.ts` |

## Design trade-offs (ประเด็นอภิปราย)

- JWT แบบ stateless: logout ลบ token ฝั่ง client เท่านั้น — token ที่ถูกขโมยใช้ได้จนหมดอายุ (`JWT_EXPIRES_IN_SECONDS`)
- Role อยู่ใน token: เปลี่ยน role ของผู้ใช้ มีผลเมื่อ token ใหม่ถูกออก
- Rate limit นับตาม IP ที่ API เห็น — เมื่อเรียกผ่าน BFF ผู้ใช้ทุกคนมาจาก IP ของ web server
- Request ID เป็นเลขเรียงลำดับ (เดาได้) — ปลอดภัยเพราะมี authorization check ไม่ใช่เพราะเดาไม่ได้
- Webhook ไปยัง URL ที่กำหนดใน config (`REVIEW_WEBHOOK_URL`) — outbound trust boundary
- Demo accounts / password ที่รู้กันทั่วไป — ใช้เฉพาะ local (seed ปฏิเสธการรันเมื่อ `NODE_ENV=production`)

## Template สำหรับ Workshop

| # | Component / Flow | STRIDE | Threat | Existing control | Risk | Mitigation |
|---|---|---|---|---|---|---|
| 1 | | | | | | |
