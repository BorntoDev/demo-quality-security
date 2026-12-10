# Case 1 — Broken Access Control · Part 1

**เป้าหมาย** — เข้าถึงสิ่งที่ "ไม่ควรเข้าถึงได้" โดยไม่ต้องมีสิทธิ์: หน้า admin, หน้า Score Board ที่ซ่อนไว้,
และข้อมูล/ตะกร้าของผู้ใช้คนอื่น (IDOR) ทั้งหมดทำบน `http://127.0.0.1:3001` เท่านั้น

> Broken Access Control = **A01:2025** อันดับ 1 ของ OWASP Top 10 — "ตรวจสิทธิ์ไม่ครบ หรือตรวจผิดฝั่ง"

| | |
|---|---|
| **Target** | OWASP Juice Shop @ `http://127.0.0.1:3001` |
| **เครื่องมือ** | Browser + DevTools (ตรวจ Network/Storage) — บางข้อใช้ curl/Postman/Bruno ก็ได้ |
| **ยืนยันผลที่** | มุมขวาบนขึ้น banner เขียว + หน้า Score Board เปลี่ยนเป็น "solved" |

## 1.1 Score Board (1★)

**Goal** — หา "หน้าที่ซ่อนอยู่" ซึ่งใช้ติดตามความคืบหน้าของทุก challenge

| Hint | รายละเอียด |
|---|---|
| Hint 1 | หน้านี้มีอยู่จริงแต่ไม่มีลิงก์ใน UI — ลองเดา route ของ Single Page App หรือเปิดไฟล์ JavaScript หลักแล้วค้นหาคำว่า `score` |
| Hint 2 | route ของ Angular app อยู่หลัง `/#/` ลองชื่อที่สื่อถึง "กระดานคะแนน" แบบมี `-` คั่น |

**ผลที่ต้องเห็น:** banner `You successfully solved a challenge: Score Board` และเปิดหน้า Score Board ได้

## 1.2 Admin Section (2★)

**Goal** — เปิดหน้าบริหารระบบ (administration) ทั้งที่ยังไม่ได้เป็น admin

| Hint | รายละเอียด |
|---|---|
| Hint 1 | เหมือน Score Board — หน้านี้มี route แต่ไม่มีเมนูให้กด ลองค้นใน JS bundle ว่ามี path ไหนที่สื่อถึง "administration" |
| Hint 2 | client-side route guard ซ่อนเมนูไว้เฉย ๆ แต่ server ไม่ได้ปิดหน้า — พิมพ์ route ตรง ๆ บน URL |

**ผลที่ต้องเห็น:** banner `You successfully solved a challenge: Admin Section`

> จุดสอน: client-side route guard = "ซ่อน" ไม่ใช่ "ป้องกัน" — authorization ที่แท้จริงต้องอยู่ฝั่ง server

## 1.3 View Basket — IDOR (2★)

**Goal** — ดูเนื้อหาตะกร้าสินค้าของผู้ใช้คนอื่น

| Hint | รายละเอียด |
|---|---|
| Hint 1 | login ด้วยบัญชีอะไรก็ได้ (หรือสมัครใหม่) แล้วเปิด DevTools → Network ดูว่าเวลากดดูตะกร้า เรียก endpoint ไหน และมี **เลข id** อะไรต่อท้าย |
| Hint 2 | เปลี่ยนเลข id นั้นเป็นเลขอื่น แล้วส่ง request ซ้ำ — server ตรวจไหมว่าตะกร้านั้นเป็นของเรา? |

**ผลที่ต้องเห็น:** banner `You successfully solved a challenge: View Basket`

## 1.4 Manipulate Basket — IDOR เขียนข้อมูล (3★)

**Goal** — เพิ่มสินค้าลงในตะกร้าของผู้ใช้ **คนอื่น**

| Hint | รายละเอียด |
|---|---|
| Hint 1 | ดู request ตอน "add to basket" ว่ามี field ไหนระบุว่าเป็นตะกร้าของใคร แล้วลองแก้ค่าให้ชี้ไปตะกร้าคนอื่น |
| Hint 2 | ถ้าแก้ตรง ๆ แล้วโดนปฏิเสธ (server เช็ค field แรก) — ลองใส่ field ระบุตะกร้า **ซ้ำสองครั้ง** ใน JSON เดียวกัน แล้วสังเกตว่า server ใช้ค่าไหนตอนเช็ค กับตอนบันทึก |

**ผลที่ต้องเห็น:** banner `You successfully solved a challenge: Manipulate Basket`

## สิ่งที่ได้เรียนรู้

- **IDOR (Insecure Direct Object Reference):** เมื่อ object id เดาได้และ server ไม่ตรวจความเป็นเจ้าของ ผู้ใช้คนหนึ่งอ่าน/เขียนข้อมูลของอีกคนได้
- **Client-side check ไร้ความหมาย:** การซ่อนเมนู/route ใน frontend กัน "คนทั่วไป" ได้ แต่กัน attacker ไม่ได้ — ต้องตรวจสิทธิ์ที่ server ทุกครั้ง
- **RBAC / ABAC:** กำหนดสิทธิ์ตาม role (เช่น admin เท่านั้นที่ review ได้) หรือตาม attribute (เช่น "เจ้าของ record เท่านั้น") และต้อง enforce ฝั่ง server
- **Mass assignment:** การยอมรับ field ที่ client ส่งมาทั้งก้อน (เช่น ระบุตะกร้าได้เอง) เปิดช่องให้แก้ข้อมูลข้ามเจ้าของ
- เทียบ RMS: `GET /api/requests/:id` ของคนอื่นตอบ **404** (ไม่ใช่ 403) และ `forbidNonWhitelisted` บล็อก field แปลกปลอม → ดู `wrap-up-owasp-m7-bridge.md`

---
ถัดไป: [Case 2 — Authentication](2_case_authentication.md)
