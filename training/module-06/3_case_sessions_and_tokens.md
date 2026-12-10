# Case 3 — Sessions & Tokens · Part 1

**เป้าหมาย** — เข้าใจว่า session/token ถูกเก็บที่ไหน มี attribute อะไรบ้างที่สำคัญ และทำไม JWT ที่ตั้งค่าผิดจึงอันตราย
ทั้งหมดทำบน `http://127.0.0.1:3001` เท่านั้น

> เกี่ยวข้องกับ **A02:2025 Security Misconfiguration** (cookie attribute หาย) และ
> **A08:2025 Software or Data Integrity Failures** (ยอมรับ token ที่ไม่ได้เซ็น)

| | |
|---|---|
| **Target** | OWASP Juice Shop @ `http://127.0.0.1:3001` |
| **เครื่องมือ** | Browser DevTools → Application/Storage + Network ; jwt.io สำหรับ decode |

## 3.1 ตรวจที่เก็บ token และ cookie attribute (ไม่ใช่ scored challenge — ทำร่วมกันทั้งห้อง)

**Goal** — หาว่า Juice Shop เก็บ JWT ไว้ที่ไหน และ cookie ขาด attribute อะไร

| ขั้น | ทำอะไร | สังเกต |
|---|---|---|
| 1 | login แล้วเปิด DevTools → Application → Local Storage | JWT ถูกเก็บใน `localStorage` (key `token`) — อ่านได้ด้วย JavaScript ใด ๆ |
| 2 | ไปที่ Application → Cookies | ดู cookie `token` / `continueCode` ว่ามี `HttpOnly`, `Secure`, `SameSite` ครบไหม |
| 3 | copy ค่า JWT ไป decode ที่ jwt.io | อ่าน header (`alg`) และ payload (email, role, password hash!) ได้โดยไม่ต้องมี secret |

**สิ่งที่ต้องเห็น:** token อยู่ใน `localStorage` (ไม่ใช่ httpOnly cookie) + payload มีข้อมูล sensitive + cookie ขาด attribute

> จุดสอน: token ใน `localStorage` ถูกขโมยด้วย XSS ได้ (JS อ่านได้) ส่วน httpOnly cookie JS อ่านไม่ได้
> แต่ cookie ต้องมี `Secure` + `SameSite` ไม่งั้นโดนดักผ่าน HTTP หรือใช้ทำ CSRF ได้

## 3.2 Unsigned JWT (5★ — **instructor demo**)

**Goal** — ปลอม JWT ให้ server ยอมรับ โดยตั้ง algorithm เป็น `none` (ไม่มีลายเซ็น)

ข้อนี้เป็น **demo ของผู้สอน** (5★ ต้องเข้าใจโครงสร้าง JWT ก่อน) ผู้เรียนดูและตอบคำถามระหว่างทาง

| แนวคิด | รายละเอียด |
|---|---|
| JWT 3 ส่วน | `header.payload.signature` — header บอก `alg`, payload คือข้อมูล, signature คือลายเซ็น |
| ช่องโหว่ | library เก่า/ตั้งค่าหละหลวม ยอมรับ `alg: none` = "ไม่ต้องตรวจลายเซ็น" → ใครก็ปลอม payload ได้ |
| ขั้นตอน (ย่อ) | แก้ header เป็น `alg: none`, แก้ payload เป็น email เป้าหมาย, ตัด signature ทิ้ง แล้วส่ง token นั้นแทนของเดิม |

**ผลที่ต้องเห็น:** banner `Unsigned JWT` (payload/ขั้นตอนจริงอยู่ใน `answer-key.md`)

## สิ่งที่ได้เรียนรู้

- **Session lifecycle:** ออก token ตอน login → ใช้จนหมดอายุ → ต้อง revoke/หมดอายุได้จริง (stateless JWT revoke ยาก — ต้องตั้ง expiry สั้น + refresh token)
- **Secure token storage:**
  - Web: httpOnly + Secure + SameSite cookie กัน XSS อ่าน token ; ถ้าใช้ `localStorage` ต้องยอมรับความเสี่ยง XSS
  - Mobile: เก็บใน Keychain (iOS) / Keystore (Android) ไม่ใช่ plain `SharedPreferences`
- **JWT ต้อง pin algorithm:** ฝั่ง server ต้องระบุ `algorithms: ['HS256']` (หรือ RS256) และ **ปฏิเสธ `none`** เสมอ
- **SSO / OAuth 2.0 (overview):** แยก "ใครคือผู้ใช้" (authentication, OIDC) ออกจาก "อนุญาตให้แอปเข้าถึงอะไร" (authorization, OAuth scope) — ไม่เก็บรหัสผ่านไว้เองหลายที่
- เทียบ RMS: JWT HS256 + pin algorithm + issuer/audience, token อยู่ใน httpOnly cookie ฝั่ง web, secure storage ฝั่ง mobile → ดู `wrap-up-owasp-m7-bridge.md`

---
ถัดไป: [Case 4 — SQL Injection](4_case_sql_injection.md)
