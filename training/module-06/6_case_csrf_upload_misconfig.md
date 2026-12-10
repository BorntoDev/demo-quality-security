# Case 6 — CSRF, File Upload & Security Misconfiguration · Part 2

**เป้าหมาย** — บังคับให้ผู้ใช้ทำ action โดยไม่ตั้งใจ (CSRF), อัปโหลดไฟล์ที่ไม่ควรอัปโหลดได้
และใช้ interface เก่าที่ไม่ได้ปิดสนิท (misconfiguration)
ทั้งหมดทำบน `http://127.0.0.1:3001` เท่านั้น

> เกี่ยวข้องกับ **A02:2025 Security Misconfiguration** (upload/deprecated interface) และ
> **A01:2025 Broken Access Control** (CSRF — ทำ action ในนามผู้อื่น)

| | |
|---|---|
| **Target** | OWASP Juice Shop @ `http://127.0.0.1:3001` |
| **เครื่องมือ** | Browser + DevTools ; upload ใช้ curl/Postman/Bruno ได้ |

## 6.1 CSRF (3★ — ตรวจความเป็นไปได้ก่อน; มักเป็น **instructor demo**)

**Goal** — ทำให้เกิดการเปลี่ยนข้อมูลโปรไฟล์ (เช่น username) จากคำขอที่มาจากเว็บอื่น

| Hint | รายละเอียด |
|---|---|
| Hint 1 | ดูว่า endpoint แก้โปรไฟล์ต้องการ CSRF token หรือไม่ (ดู request ใน DevTools) — ถ้าไม่มี token กันไว้ แปลว่าเว็บอื่นยิงแทนเราได้ |
| Hint 2 | challenge นี้ตรวจจาก `Origin`/`Referer` ที่มาจากโดเมนภายนอกที่กำหนด — ต้องให้คำขอมาจากโดเมนนั้น |

**ผลที่ต้องเห็น:** banner `CSRF`

> **ข้อควรรู้ (SameSite):** ใน Chrome ปัจจุบัน cookie ตั้ง `SameSite=Lax` เป็น default ซึ่ง **บล็อก** การส่ง cookie
> ไปกับ cross-site POST form อัตโนมัติ ทำให้ CSRF แบบ auto-submit คลาสสิกไม่ทำงานในเบราว์เซอร์ยุคนี้
> → แนะนำให้ผู้สอน **demo ผ่าน API client (ปลอม `Origin` header)** เพื่อพิสูจน์ว่า **ฝั่ง server ไม่มี CSRF protection เลย**
> แล้วอธิบายว่า SameSite เป็นเพียง defense-in-depth ชั้น browser ไม่ใช่การแก้ที่ server (ค่าจริงใน `answer-key.md`)

## 6.2 Upload Size (3★)

**Goal** — อัปโหลดไฟล์ที่ **ใหญ่เกินกว่าที่ควรอนุญาต**

| Hint | รายละเอียด |
|---|---|
| Hint 1 | ช่องอัปโหลดไฟล์ร้องเรียน (complaint) จำกัดชนิดไฟล์ไว้ แต่ลองดูว่าจำกัด **ขนาด** จริงจังแค่ไหน |
| Hint 2 | สร้างไฟล์ชนิดที่อนุญาต (เช่น PDF) แต่ขนาดเกินเกณฑ์ (เกิน ~100 KB) แล้วอัปโหลด |

**ผลที่ต้องเห็น:** banner `Upload Size`

## 6.3 Upload Type (3★)

**Goal** — อัปโหลดไฟล์ **ชนิดที่ไม่ได้อยู่ในรายการอนุญาต**

| Hint | รายละเอียด |
|---|---|
| Hint 1 | ชนิดที่อนุญาตมีจำกัด (เอกสาร/archive) — ลองไฟล์นามสกุลอื่นที่ไม่ควรรับ |
| Hint 2 | ถ้า UI กรองไว้ ให้ยิงผ่าน API client ตรง ๆ โดยตั้งนามสกุลไฟล์เป็นชนิดที่ไม่อนุญาต |

**ผลที่ต้องเห็น:** banner `Upload Type`

## 6.4 Deprecated Interface (2★)

**Goal** — ใช้ interface B2B เก่าที่ถูกประกาศเลิกใช้ แต่ยังไม่ได้ปิดสนิท

| Hint | รายละเอียด |
|---|---|
| Hint 1 | ช่องอัปโหลดเดียวกันเคยรองรับไฟล์ชนิดหนึ่งสำหรับระบบ B2B ที่ตอนนี้ "เลิกใช้แล้ว" แต่ยังรับอยู่ |
| Hint 2 | ลองอัปโหลดไฟล์ชนิดนั้น (รูปแบบ markup ที่ใช้แลกเปลี่ยนข้อมูล) — server จะตอบด้วยสถานะ "เลิกใช้แล้ว" แต่ก็ประมวลผลให้ |

**ผลที่ต้องเห็น:** banner `Deprecated Interface`

## สิ่งที่ได้เรียนรู้

- **CSRF:** ป้องกันด้วย anti-CSRF token (synchronizer/double-submit), ตรวจ `Origin`/`Sec-Fetch-Site` ฝั่ง server, และ `SameSite` cookie (defense-in-depth ชั้น browser)
- **File upload:** ต้องตรวจทั้ง **ชนิด** (ด้วย content/magic bytes ไม่ใช่แค่นามสกุล), **ขนาด** (จำกัดจริง), และเก็บไฟล์นอก webroot/ไม่ให้ execute
- **Deprecated interface / attack surface เก่า:** endpoint/interface ที่เลิกใช้ต้อง "ปิด" จริง ไม่ใช่แค่ซ่อน — ของที่ยังเปิดอยู่คือช่องโหว่
- **Security misconfiguration:** default ที่หละหลวม, interface ที่ลืมปิด, error ที่เผยข้อมูล — ต้องมี config ปลอดภัยและ review สม่ำเสมอ
- เทียบ RMS: BFF ตรวจ `Origin`/`Sec-Fetch-Site` + SameSite cookie, body size limit, `forbidNonWhitelisted`, Helmet/CORS allowlist → ดู `wrap-up-owasp-m7-bridge.md`

---
กลับไปที่ [ภาพรวม Module 6](README.md) · สรุปและเชื่อม Module 7: [wrap-up-owasp-m7-bridge.md](wrap-up-owasp-m7-bridge.md)
