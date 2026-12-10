# Case 2 — Authentication · Part 1

**เป้าหมาย** — เข้าสู่ระบบในฐานะผู้อื่นโดยไม่รู้รหัสผ่าน ด้วย SQL Injection ที่หน้า login และเจาะบัญชีที่ตั้งรหัสผ่านอ่อน
ทั้งหมดทำบน `http://127.0.0.1:3001` เท่านั้น

> Authentication Failures = **A07:2025** · ช่อง login ที่ต่อ SQL จาก input ตรง ๆ จัดอยู่ใน **A05:2025 Injection** ด้วย

| | |
|---|---|
| **Target** | OWASP Juice Shop @ `http://127.0.0.1:3001` |
| **เครื่องมือ** | Browser (หน้า Login) + DevTools |
| **ยืนยันผลที่** | login สำเร็จ + banner เขียวมุมขวาบน |

## 2.1 Login Admin — SQL Injection (2★)

**Goal** — login เป็น admin โดยไม่รู้รหัสผ่าน

| Hint | รายละเอียด |
|---|---|
| Hint 1 | query login น่าจะเอา email ของเราไปต่อใน SQL ตรง ๆ — ลองใส่ตัวอักษรที่ทำให้ query "เป็นจริงเสมอ" ลงในช่อง email |
| Hint 2 | ปิดท้ายเงื่อนไขด้วย SQL comment (`--`) เพื่อตัดส่วนตรวจรหัสผ่านทิ้ง — ผู้ใช้แรกในตาราง (`users`) มักเป็น admin |

**ผลที่ต้องเห็น:** เข้าหน้าได้ในฐานะ `admin@juice-sh.op` + banner `Login Admin`

## 2.2 Login Jim / Login Bender (3★)

**Goal** — login เป็นผู้ใช้เฉพาะคน (Jim, Bender) โดยไม่รู้รหัสผ่าน

| Hint | รายละเอียด |
|---|---|
| Hint 1 | คราวนี้ไม่เอาผู้ใช้แรก แต่เจาะจงคน — ต้องรู้ email ของเป้าหมายก่อน (ลองหาจากรีวิวสินค้า/ข้อมูลที่เปิดเผย) |
| Hint 2 | ใส่ email จริงของเป้าหมาย แล้วตามด้วยไวยากรณ์ที่ตัดการตรวจรหัสผ่านทิ้ง (comment) ในช่อง email ช่องเดียว |

**ผลที่ต้องเห็น:** banner `Login Jim` และ `Login Bender`

## 2.3 Password Strength (2★)

**Goal** — login เป็น admin ด้วย **รหัสผ่านจริง** (ไม่ใช่ injection) เพราะรหัสอ่อนเกินไป

| Hint | รายละเอียด |
|---|---|
| Hint 1 | จาก SQLi ก่อนหน้า เราเห็น hash ของ admin — เป็น MD5 ที่ไม่มี salt ลองนำ hash ไปค้นใน rainbow table / เดารหัสยอดฮิต |
| Hint 2 | เป็นรหัสที่ขึ้นต้นด้วยชื่อ role ตามด้วยเลขเรียง 3 ตัว — ลอง login ด้วยรหัสนั้นตรง ๆ (ไม่ใช้ injection) |

**ผลที่ต้องเห็น:** banner `Password Strength`

## สิ่งที่ได้เรียนรู้

- **SQL Injection ที่ login:** ถ้า query ถูกประกอบด้วยการต่อ string จาก input ผู้ใช้ attacker เขียน logic ของ query ใหม่ได้ (bypass การตรวจรหัสผ่าน)
- **Password hashing:** MD5/SHA ธรรมดา (unsalted, fast) แตกด้วย rainbow table ได้ทันที — ต้องใช้ **bcrypt/argon2** ที่ช้าโดยตั้งใจ + per-user salt
- **Weak password policy:** รหัสยอดฮิต/สั้น ถูก brute-force/เดาได้ — ต้องบังคับความยาว, ตรวจกับ breach list, และใส่ rate limit/lockout
- **ข้อความ error เดียวกัน:** "email ผิด" กับ "รหัสผ่านผิด" ต้องตอบเหมือนกัน (กัน user enumeration)
- เทียบ RMS: Prisma ใช้ parameterized query (SQLi ไม่ติด), รหัสผ่าน bcrypt, login มี rate limit และข้อความ error เดียว → ดู `wrap-up-owasp-m7-bridge.md`

---
ถัดไป: [Case 3 — Sessions & Tokens](3_case_sessions_and_tokens.md)
