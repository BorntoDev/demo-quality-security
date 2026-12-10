# Worksheet — Attack Surface Map (Module 5)

> พิมพ์ 1 หน้า A4: [worksheet.html](worksheet.html) · ตัวอย่างที่กรอกแล้ว: [example-rms-filled.md](example-rms-filled.md) (ผู้สอนแจกหลังจบ Workshop)
> **ข้อมูลลับ** — ห้ามเขียน IP จริง, password, secret, ชื่อ server ภายใน · ห้ามโพสต์รูปลงกลุ่มสาธารณะ · เก็บไว้ใช้ใน Module 6

**ทีม:** ______________ **ระบบ:** ______________ **วันที่:** ______________
**สมาชิก (บทบาท):** ____________________________________________________________

## ① System sketch (3 นาที)

วาด: ผู้ใช้ → Client (Web / Flutter) → Server (BFF / API) → Database → ระบบภายนอก · ใช้ **เส้นประ = Trust boundary**

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                                                                              │
│                                                                              │
│                                                                              │
│                                                                              │
│                                                                              │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

## ② Entry points (4 นาที) — ครบ 5 ประเภท: Web Form · API · File Upload · Webhook · Query Parameter (ไม่มี → เขียน "ไม่มี")

| EP# | Entry point (ประเภท + path/หน้าจอ) | Who can reach it (Anonymous / Logged-in / Role / Internal) | Data (เข้า → ออก) | Trust boundary crossed |
|---|---|---|---|---|
| EP1 | | | | |
| EP2 | | | | |
| EP3 | | | | |
| EP4 | | | | |
| EP5 | | | | |
| EP6 | | | | |

## ③ Sensitive data — เข้าถึงได้ทางไหนบ้าง? (2 นาที)

| ข้อมูลสำคัญ (Asset) | เก็บที่ไหน | ทางเข้าถึง (EP#, DB port, backup, log, admin tool, ระบบภายนอก) |
|---|---|---|
| | | |
| | | |

## ④ STRIDE checklist (2 นาที) — ติ๊ก ✓ ถ้า "เป็นไปได้" แล้วเขียนภัย 1 ประโยค

S = ปลอมตัวได้ไหม · T = แก้ข้อมูลได้ไหม · R = พิสูจน์ได้ไหมว่าใครทำ · I = ข้อมูลรั่วได้ไหม · D = ทำให้ล่ม/ล็อกคนอื่นได้ไหม · E = ทำสิ่งที่เกินสิทธิ์ได้ไหม

| EP# | S | T | R | I | D | E | ภัยที่คิดว่าเกิดได้ (1 ประโยค) |
|---|---|---|---|---|---|---|---|
| EP1 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | |
| EP2 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | |
| EP3 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | |
| EP4 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | |
| EP5 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | |
| EP6 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | |

## ⑤ Risk scoring (3 นาที) — Score = L × I

**L (Likelihood)** 1 = ต้องเป็นคนในที่มีสิทธิ์สูง / มี control ได้ผลแล้ว · 2 = ผู้ใช้ที่ Login แล้ว หรือต้องพึ่ง config ที่อาจลืมเปลี่ยน · 3 = ใครก็ได้ที่เข้าถึง URL/เครือข่าย ด้วย Browser/curl/script
**I (Impact)** 1 = กระทบคนเดียว กู้คืนได้เร็ว · 2 = ข้อมูลภายในรั่ว / ระบบหยุดบางส่วน · 3 = ข้อมูลส่วนบุคคล/การเงินรั่วมาก, อนุมัติปลอม, ล่มทั้งวัน

| R# | ภัย (ใคร ทำอะไร ผ่าน EP ไหน) | EP# | STRIDE | Control ที่มีอยู่ (ไม่แน่ใจ → "?") | L | I | Score |
|---|---|---|---|---|---|---|---|
| R1 | | | | | | | |
| R2 | | | | | | | |
| R3 | | | | | | | |
| R4 | | | | | | | |
| R5 | | | | | | | |
| R6 | | | | | | | |

Score 6–9 = แก้ก่อน · 3–4 = วางแผน + เพิ่ม Test · 1–2 = ยอมรับได้ (เขียนเหตุผล) · คะแนนเท่ากัน → Impact สูงกว่า → ไม่ต้อง Login → แก้ถูกกว่า

## ⑥ Top 3 — ใช้ต่อใน Module 6 (1 นาที)

| Top | R# | ความเสี่ยง (1 ประโยค) | Score | OWASP Top 10:2025 | Owner | Next step (แก้ / เพิ่ม Test / ตรวจโค้ด) | Module 6 challenge that matches *(เติมตอน Wrap-up Module 6)* |
|---|---|---|---|---|---|---|---|
| **T1** | | | | A__ | | | |
| **T2** | | | | A__ | | | |
| **T3** | | | | A__ | | | |

OWASP Top 10:2025 — A01 Broken Access Control · A02 Security Misconfiguration · A03 Software Supply Chain Failures · A04 Cryptographic Failures · A05 Injection · A06 Insecure Design · A07 Authentication Failures · A08 Software or Data Integrity Failures · A09 Security Logging & Alerting Failures · A10 Mishandling of Exceptional Conditions
