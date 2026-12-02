# Module 6 — Application Security

## Base Application = Secure baseline

Base application ใช้ secure coding practices ตามปกติ (ดูตาราง Controls ใน [Module 5](../module-05/README.md)) เพื่อใช้เป็น "ค่าอ้างอิง" ก่อนศึกษาเวอร์ชันที่มีช่องโหว่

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

## Vulnerable Version (Phase ถัดไป)

ยังไม่สร้างใน Phase นี้ ข้อกำหนดเมื่อสร้าง:

- แยกไว้ที่ `training/module-06/vulnerable-app/` — **ไม่แก้ไข `apps/`**
- มี compose file ของตัวเอง bind เฉพาะ `127.0.0.1` และใช้ฐานข้อมูลแยก
- ทุกช่องโหว่มีป้าย `// VULNERABLE (training): ...` และมีเฉลยแยกไฟล์
- README ระบุชัดเจนว่าใช้เฉพาะ local training environment ห้าม deploy
