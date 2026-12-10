# Case 5 — Cross-Site Scripting (XSS) · Part 2

**เป้าหมาย** — ฉีด HTML/JavaScript ให้ทำงานในเบราว์เซอร์ของเหยื่อ ผ่าน 3 ช่องทาง: DOM, Reflected, และผ่าน API โดยตรง
ทั้งหมดทำบน `http://127.0.0.1:3001` เท่านั้น

> ใน OWASP Top 10:2025 XSS ถูกจัดอยู่ใต้ **A05:2025 Injection**

| | |
|---|---|
| **Target** | OWASP Juice Shop @ `http://127.0.0.1:3001` |
| **เครื่องมือ** | Browser + DevTools ; ข้อ 5.3 ใช้ curl/Postman/Bruno |
| **payload ร่วม** | ทุกข้อใช้ payload `<iframe>` รูปแบบเดียวกัน — ดูค่าเต็มใน `answer-key.md` |

## 5.1 DOM XSS (1★)

**Goal** — ให้ payload ทำงานจากการที่ frontend เอา input ไปเขียนลง DOM โดยไม่ encode

| Hint | รายละเอียด |
|---|---|
| Hint 1 | ช่อง **search** ด้านบน: หลังค้นหา คำค้นจะถูกแสดงกลับบนหน้า — ลองใส่ tag HTML แทนคำค้นปกติ |
| Hint 2 | ใช้ `<iframe>` ที่ `src` เป็น `javascript:` เพื่อให้ JS ทำงานเมื่อ frontend เขียนค่าลง DOM โดยตรง |

**ผลที่ต้องเห็น:** กล่อง `alert` เด้งขึ้น + banner `DOM XSS`
**หมายเหตุ:** ข้อนี้เป็น client-side detection (ผ่าน WebSocket) — ต้องทำใน **browser จริง** เท่านั้น

## 5.2 Reflected XSS (2★)

**Goal** — ให้ payload สะท้อนกลับมาทำงาน จากค่าใน URL/parameter ที่ server ส่งคืนหน้าเพจ

| Hint | รายละเอียด |
|---|---|
| Hint 1 | หน้า "track order / order history" รับเลข order ผ่าน parameter แล้วแสดงกลับ — ลองแทนเลขด้วย payload |
| Hint 2 | ใช้ payload `<iframe>` ตัวเดียวกับ DOM XSS แต่ส่งผ่าน parameter ของหน้า track result |

**ผลที่ต้องเห็น:** `alert` เด้ง + banner `Reflected XSS`

## 5.3 API-only XSS (3★) — ผ่าน Postman/Bruno/curl

**Goal** — ฉีด payload ลง field ที่ **UI บล็อกไว้** แต่ **API ไม่ได้ sanitize** (เช่น description ของสินค้า)

| Hint | รายละเอียด |
|---|---|
| Hint 1 | UI อาจไม่ให้แก้ field นี้ หรือกรอง input ให้ — แต่ลองยิง request ไปที่ REST endpoint ของสินค้าโดยตรง (ต้องมี token admin จาก Case 2) |
| Hint 2 | ใช้ method ที่แก้ไขข้อมูลสินค้า (update) แล้วใส่ payload `<iframe>` ลงใน field `description` — ข้ามหน้าเว็บไปเลย |

**ผลที่ต้องเห็น:** banner `API-only XSS` (ตรวจที่ server เมื่อ description มี payload)

> จุดสอน: การกรองเฉพาะฝั่ง UI ไม่พอ — attacker ยิง API ตรงได้ ต้อง validate/encode ที่ server/ชั้นข้อมูลเสมอ

## สิ่งที่ได้เรียนรู้

- **ประเภท XSS:** DOM-based (frontend เขียน DOM เอง), Reflected (สะท้อนจาก request), Stored/Persisted (เก็บใน DB แล้วเด้งใส่ผู้อื่น)
- **Output encoding / escaping:** encode ข้อมูลตาม context (HTML, attribute, JS, URL) ก่อนแสดงผล — framework อย่าง React/Angular escape ให้โดย default ถ้าไม่ bypass (`dangerouslySetInnerHTML`, `bypassSecurityTrust*`)
- **Validate/sanitize ที่ server:** กรองฝั่ง client เป็นแค่ UX — ชั้นจริงต้องอยู่ที่ server/API
- **Content Security Policy (CSP):** header ที่จำกัดว่าโหลด/รัน script จากที่ไหนได้ — ลดผลกระทบแม้มี XSS หลุด (เช่น block inline script)
- เทียบ RMS: React escape อัตโนมัติ, ไม่ใช้ `dangerouslySetInnerHTML`, token อยู่ใน httpOnly cookie (XSS ขโมย token ไม่ได้ง่าย) → ดู `wrap-up-owasp-m7-bridge.md`

---
ถัดไป: [Case 6 — CSRF, File Upload, Security Misconfiguration](6_case_csrf_upload_misconfig.md)
