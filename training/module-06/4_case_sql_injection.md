# Case 4 — SQL Injection · Part 2

**เป้าหมาย** — เห็นว่า input ที่ถูกต่อเข้า SQL query ตรง ๆ ทำให้ attacker เปลี่ยน logic ของ query ได้
ทั้ง bypass การตรวจสอบ และทำให้ query พังจน server เปิดเผย error ภายใน
ทั้งหมดทำบน `http://127.0.0.1:3001` เท่านั้น

> Injection = **A05:2025** · ใน Top 10:2025 นี้ XSS ก็ถูกจัดอยู่ใต้ Injection ด้วย

| | |
|---|---|
| **Target** | OWASP Juice Shop @ `http://127.0.0.1:3001` |
| **เครื่องมือ** | Browser + DevTools (หรือ curl/Postman/Bruno) |

## 4.1 Login Bypass (ทบทวนจาก Case 2)

SQL Injection ที่หน้า login (Case 2.1–2.2) คือ injection แบบ **authentication bypass** — ทบทวนว่าทำไม
`email` ที่ใส่ไวยากรณ์ SQL + comment ถึงทำให้ query "เป็นจริงเสมอ" และข้ามการตรวจรหัสผ่านได้

## 4.2 Error Handling — SQLi ทำให้ query พัง (1★)

**Goal** — ทำให้ server เกิด error ที่จัดการไม่เรียบร้อย จนเผย stack trace / รายละเอียดภายใน

| Hint | รายละเอียด |
|---|---|
| Hint 1 | ลองใส่ตัวอักษรพิเศษ (เช่น เครื่องหมาย quote เดี่ยว หรือวงเล็บ) ลงในช่องค้นหาสินค้า เพื่อทำให้ SQL ไม่สมบูรณ์ |
| Hint 2 | ดู response ของ request ค้นหาใน DevTools → Network — เมื่อ query พัง server ตอบ `500` พร้อม error object ที่ไม่ควรเปิดเผย |

**ผลที่ต้องเห็น:** banner `Error Handling` + เห็น response 500 ที่มีรายละเอียด error ภายใน (เช่น SQL/stack)

> ข้อนี้คาบเกี่ยว 2 เรื่อง: input ไม่ถูก sanitize (**A05 Injection**) และ error ที่จัดการไม่เรียบร้อย
> เปิดเผยข้อมูลภายใน (**A10:2025 Mishandling of Exceptional Conditions**)

## สิ่งที่ได้เรียนรู้

- **Parameterized query / prepared statement:** แยก "คำสั่ง SQL" ออกจาก "ข้อมูล" — input ถูกส่งเป็นพารามิเตอร์ ไม่ถูกตีความเป็น syntax → SQLi ไม่ติด
- **ORM ที่ bind parameter ให้ (เช่น Prisma):** ปลอดภัยโดย default ตราบที่ไม่เขียน raw SQL ต่อ string เอง
- **Input validation + allowlist:** ตรวจชนิด/รูปแบบ input ก่อนใช้งาน
- **Error handling ที่ดี:** ตอบ error กลาง ๆ ให้ผู้ใช้ (ไม่มี stack/SQL) และ log รายละเอียดไว้ฝั่ง server เท่านั้น
- เทียบ RMS: Prisma parameterized ทั้งหมด, `AllExceptionsFilter` ไม่ส่ง stack trace, ข้อความ error เป็น format เดียว → ดู `wrap-up-owasp-m7-bridge.md`

---
ถัดไป: [Case 5 — Cross-Site Scripting (XSS)](5_case_xss.md)
