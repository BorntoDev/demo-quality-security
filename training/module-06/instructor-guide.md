# Module 6 — Instructor Guide (Hands-on Hacking Lab, Day 2)

Target เดียวตลอด Module: **OWASP Juice Shop @ `http://127.0.0.1:3001`** (`NODE_ENV=unsafe`, image pin `v20.5.0`)
เอกสารผู้เรียน: `1_case_*` – `6_case_*` · เฉลยผู้สอน: [`answer-key.md`](answer-key.md) · สรุป: [`wrap-up-owasp-m7-bridge.md`](wrap-up-owasp-m7-bridge.md)

> รูปแบบ: ผู้เรียนเจาะเองทีละข้อ → **ผู้สอนหยุดอธิบาย defense หลังจบแต่ละกลุ่ม** (ไม่ใช่หลังทุกข้อ) เพื่อคุมเวลา

## เตรียมก่อนสอน (Prerequisites)

- [ ] Docker Desktop รันอยู่ + pull image ล่วงหน้า: `docker pull bkimminich/juice-shop:v20.5.0` (ยืนยัน pull ได้แล้ว 2026-12-10)
      — fallback: `latest` (เครื่องผู้สอนมีอยู่แล้ว รายงาน 20.4.0-SNAPSHOT)
- [ ] รัน container: `docker compose -f docker-compose.juice-shop.yml up -d` → เปิด `http://127.0.0.1:3001`
- [ ] ตรวจว่า `NODE_ENV=unsafe` (มิฉะนั้น Reflected/API XSS, XXE, Deprecated Interface จะถูกปิด): `docker exec m6-juice-shop printenv NODE_ENV`
- [ ] เตรียม API client (Postman / Bruno / curl) สำหรับข้อที่ยิง REST ตรง (Manipulate Basket, API XSS, upload)
- [ ] ซ้อม Unsigned JWT demo (5★) และ CSRF demo ล่วงหน้า — ดู `answer-key.md`
- [ ] เช็ค solved ด้วย: `curl -s http://127.0.0.1:3001/api/Challenges/` (field `solved`)

## Setup / Fallback เครื่องผู้เรียน

| สถานการณ์ | ทำอย่างไร |
|---|---|
| ผู้เรียนรัน Docker ได้ | แต่ละคนรัน container ของตัวเองที่ `127.0.0.1:3001` (bind local เท่านั้น — เครื่องอื่นเข้าไม่ได้ และไม่ชนกัน) |
| ผู้เรียนรัน Docker **ไม่ได้** | **จับคู่ (pair up)** กับเพื่อนที่รันได้ — คนขับ 1 ดู 1 สลับกันต่อข้อ |
| ทั้งห้องรันไม่ได้ / เครือข่ายบล็อก | ผู้สอน **แชร์หน้าจอ** เดินทีละข้อ ให้ผู้เรียนตอบ hint ก่อนเฉลย |
| ยิง API ไม่เป็น | ใช้ curl snippet ใน `answer-key.md` ฉายบนจอให้ลอกรูปแบบ (เปลี่ยนค่าเอง) |

## Safety (ย้ำก่อนเริ่มทุกครั้ง)

- ทดสอบได้เฉพาะ **`http://127.0.0.1:3001`** — นี่คือ authorised local training environment
- ห้าม scan/attack: ระบบจริงของบริษัท, production, เว็บของผู้อื่น, หรือ RMS stack ของ Module อื่น
- เทคนิคในห้องนี้ **ผิดกฎหมาย** ถ้าใช้กับระบบที่ไม่ได้รับอนุญาตเป็นลายลักษณ์อักษร
- ไม่ copy payload ไปวางใน production / ticket จริง

---

## Part 1 — Broken Access Control & Authentication · 09:30–10:45 (75 นาที)

| เวลา | ช่วง | ทำอะไร | ไฟล์ |
|---|---|---|---|
| 09:30–09:40 (10) | เปิด + Safety + Score Board | ย้ำ safety, เปิด Juice Shop, ให้ทุกคนหา **Score Board** (1★) ด้วยตัวเอง — warm-up | `1_case` 1.1 |
| 09:40–10:00 (20) | **Broken Access Control** | Admin Section (2★) → View Basket IDOR (2★) → Manipulate Basket (3★) | `1_case` 1.2–1.4 |
| 10:00–10:20 (20) | **Authentication** | Login Admin SQLi (2★) → Login Jim/Bender (3★) → Password Strength (2★) | `2_case` |
| 10:20–10:45 (25) | **Sessions & Tokens** | ตรวจ token ใน localStorage/cookie (DevTools) ร่วมกัน → **Unsigned JWT demo** (5★) | `3_case` |

**อธิบายหลังจบกลุ่ม Broken Access Control (~2 นาที):**
- client-side route guard = "ซ่อน" ไม่ใช่ "ป้องกัน" — authz จริงต้องอยู่ที่ server
- **RBAC** (ตาม role) vs **ABAC** (ตาม attribute เช่น "เจ้าของ record")
- IDOR + mass assignment: object id เดาได้ + server ไม่ตรวจเจ้าของ/ไม่ตรวจ field ที่รับ
- โยงไป RMS: ของคนอื่นตอบ **404**, `forbidNonWhitelisted` บล็อก field แปลก (ชี้ `requests.service.ts`)

**อธิบายหลังจบกลุ่ม Authentication (~2 นาที):**
- SQLi login = ต่อ input เข้า SQL ตรง ๆ → ใช้ parameterized query
- password hashing: MD5 unsalted แตกด้วย rainbow table → bcrypt/argon2 + salt + policy + rate limit
- ข้อความ error เดียวกัน (กัน user enumeration)

**อธิบายหลังจบกลุ่ม Sessions & Tokens (~3 นาที):**
- token ใน `localStorage` โดน XSS ขโมยได้; httpOnly cookie อ่านด้วย JS ไม่ได้ แต่ต้องมี `Secure`+`SameSite`
- session lifecycle + secure storage (web: httpOnly cookie / mobile: Keychain·Keystore)
- JWT ต้อง pin algorithm + ปฏิเสธ `none` (คือรากของ Unsigned JWT)
- overview **SSO / OAuth 2.0**: แยก authentication (ใครคือผู้ใช้) ออกจาก authorization (อนุญาตให้เข้าถึงอะไร)

---

## Part 2 — Injection & Client-side · 11:00–12:00 (60 นาที)

| เวลา | ช่วง | ทำอะไร | ไฟล์ |
|---|---|---|---|
| 11:00–11:10 (10) | **SQL Injection** | ทบทวน login bypass → Error Handling (1★, SQLi ทำ query พัง) | `4_case` |
| 11:10–11:30 (20) | **XSS** | DOM XSS (1★, browser) → Reflected XSS (2★) → API-only XSS (3★ ผ่าน API client) | `5_case` |
| 11:30–11:50 (20) | **CSRF / Upload / Misconfig** | CSRF (3★ demo) → Upload Size (3★) → Upload Type (3★) → Deprecated Interface (2★) | `6_case` |
| 11:50–12:00 (10) | **Morning Wrap-up** | รวมช่องโหว่ → map OWASP Top 10:2025 → เทียบ top-3 risk ของแต่ละทีม (M5) → สะพานสู่ M7 | `wrap-up-owasp-m7-bridge.md` |

**อธิบายหลังจบกลุ่ม Injection (~2 นาที):**
- parameterized query / prepared statement แยก "คำสั่ง" ออกจาก "ข้อมูล"
- error handling: ตอบ error กลาง ๆ, ไม่เผย stack/SQL (A10:2025)

**อธิบายหลังจบกลุ่ม XSS (~3 นาที):**
- 3 ชนิด: DOM / Reflected / Stored
- **output encoding** ตาม context + framework escape (React/Angular) + อย่า bypass
- **CSP** เป็นชั้นลดผลกระทบแม้มี XSS หลุด
- ย้ำ: กรองฝั่ง UI ไม่พอ (API XSS พิสูจน์แล้ว) — ต้อง validate ที่ server

**อธิบายหลังจบกลุ่ม CSRF/Upload/Misconfig (~2 นาที):**
- **CSRF + SameSite:** Chrome ปัจจุบันตั้ง `SameSite=Lax` default → auto-submit CSRF คลาสสิกไม่ทำงาน
  จึง **demo ผ่าน API client (ปลอม `Origin`)** เพื่อพิสูจน์ว่า server ไม่มี CSRF protection — SameSite เป็น defense-in-depth ชั้น browser เท่านั้น
- file upload: ตรวจ **ชนิด (magic bytes)** + **ขนาด** + เก็บนอก webroot
- deprecated interface: ของที่เลิกใช้ต้อง "ปิด" จริง

**Morning Wrap-up (10 นาที) — ขั้นตอน:**
1. รวมรายการช่องโหว่ที่เจาะได้วันนี้ (ใช้ตารางใน `wrap-up-owasp-m7-bridge.md`)
2. map แต่ละตัวเข้าหมวด **OWASP Top 10:2025** (ย้ำว่า Juice Shop tag ใช้เลข 2021 — ต้อง map มา 2025)
3. แต่ละทีมหยิบ **Top 3 (T1–T3)** จากข้อ ⑥ ของ [Worksheet Module 5](../module-05/worksheet.md) แล้วเติมคอลัมน์ "Module 6 challenge that matches"
4. ชี้ว่า RMS ป้องกันไว้อย่างไร และ **Module 7 case ไหน** detect/regress (IDOR→Case 4, XSS/headers→Case 2 ZAP, deps→Case 3 Trivy, injection→Case 1 Semgrep)

---

## สถานะ challenge (ยืนยันบน instance นี้แล้ว)

ยืนยัน solved ผ่าน API/HTTP **16/17** ข้อ — เหลือ **DOM XSS** ที่เป็น browser-only (client-side WebSocket detection) จึงยืนยันใน browser จริงในห้อง
Unsigned JWT (5★) และ CSRF (3★) ยืนยันได้ แต่จัดเป็น **instructor demo** ตาม outline
รายละเอียด payload/ขั้นตอน: [`answer-key.md`](answer-key.md)

## รีเซ็ตหลังสอน

```bash
docker restart m6-juice-shop   # state อยู่ใน memory → ล้าง progress ให้กลุ่ม/รอบถัดไป
```
