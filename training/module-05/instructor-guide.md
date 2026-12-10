# Module 5 — Instructor Guide (30 นาที · Day 2 09:00–09:30)

> Threat Modeling & Attack Surface Mapping — ไม่มีสไลด์ ใช้ [README.md](README.md) (DFD ของ RMS) บนจอ + [worksheet.md](worksheet.md) / [worksheet.html](worksheet.html) แบบพิมพ์
> เฉลยสำหรับผู้สอน: [example-rms-filled.md](example-rms-filled.md) — **อย่าแจกก่อนจบ Workshop**

## เป้าหมาย (สิ่งที่ผู้เรียนได้กลับไป)

1. ตั้งคำถาม STRIDE 6 ข้อกับ Entry point ได้ และชี้ Trust boundary บนภาพระบบของตัวเองได้
2. รู้ว่า OWASP Top 10 มีหมวดอะไรบ้าง (ไม่ต้องจำ ใช้เป็น "ภาษากลาง" ตอน Module 6)
3. ให้คะแนนความเสี่ยงด้วย Likelihood × Impact (1–3) แล้วเลือก **Top 3** ของทีม — ใบนี้จะถูกหยิบกลับมาใช้ตอน Wrap-up ของ Module 6 (OWASP Juice Shop)

## ลำดับการสอน

| เวลา | นาที | หัวข้อ | สิ่งที่ทำ | ใช้ |
|---|---|---|---|---|
| 09:00–09:02 | 2 | เปิด | "เมื่อวาน Test บอกว่าระบบ **ทำงานได้** — วันนี้ถามว่าระบบ **พังได้อย่างไร** ถ้ามีคนตั้งใจทำให้พัง" · แจก Worksheet 1 ใบ/ทีม | Worksheet |
| 09:02–09:05 | 3 | STRIDE + Trust boundary | ชี้ DFD ของ RMS บนจอ: เส้นประ = Trust boundary · ไล่ STRIDE 6 ตัว (ตารางด้านล่าง) ตัวละ 1 ประโยค | `README.md` |
| 09:05–09:08 | 3 | OWASP Top 10 | อ่านหัวข้อ 10 หมวดเร็ว ๆ — เน้น A01, A02, A05, A07 ที่เจอบ่อยในระบบราชการ/รัฐวิสาหกิจ | ตาราง OWASP |
| 09:08–09:10 | 2 | จัดลำดับความเสี่ยง | อธิบาย L × I (1–3) · **Demo 1 แถว** ของ RMS: Swagger เปิดอยู่ → L3 × I2 = 6 | ตารางคะแนน |
| 09:10–09:25 | 15 | **Workshop** | ทีมกรอก Worksheet (Checkpoint ด้านล่าง) ผู้สอนเดินดูทุกโต๊ะ | Worksheet |
| 09:25–09:30 | 5 | Share | ทีมละ ≤ 60 วินาที: อ่าน **Top 1** + เหตุผลของคะแนน · ปิดด้วยสะพานไป Module 6 | — |

> ทีมมากกว่า 5 ทีม → ให้แชร์เฉพาะ Top 1 และผู้สอนเลือก 3 ทีมที่ Top 1 ต่างกันที่สุด; ที่เหลือถ่ายรูปส่งผู้สอน (ดูเรื่องความลับด้านล่าง)

### Checkpoint ระหว่าง Workshop (ประกาศเวลาออกเสียง)

| เวลา | ควรเสร็จ | ถ้ายังไม่ถึง |
|---|---|---|
| 09:13 | ① ภาพระบบ — กล่อง + ลูกศร + เส้นประ Trust boundary | วาดแค่ 4 กล่อง: User → Frontend → Backend → DB แล้วไปต่อ |
| 09:17 | ② Entry points อย่างน้อย 5 แถว (ครบ 5 ประเภท: Web Form, API, File Upload, Webhook, Query Parameter — ประเภทไหนไม่มีให้เขียน "ไม่มี") | ช่วยถาม "หน้าจอไหนมีช่องให้พิมพ์? มี Upload ไฟล์ไหม? ระบบอื่นเรียกเข้ามาไหม?" |
| 09:20 | ③ Sensitive data + ④ STRIDE ติ๊กครบทุก Entry point | ข้าม Entry point ที่ "Who can reach" เป็น Internal เท่านั้น |
| 09:23 | ⑤ ให้คะแนน L × I อย่างน้อย 5 ความเสี่ยง | ให้คะแนนเฉพาะช่องที่ติ๊ก STRIDE ไว้ |
| 09:25 | ⑥ **Top 3** ครบ มี Owner | ผู้สอนเลือกให้ 1 ข้อจากคะแนนสูงสุด |

## เตรียมก่อนวันสอน

- [ ] พิมพ์ [worksheet.html](worksheet.html) (A4, 1 หน้า) — 1 ใบ/ทีม + สำรอง 3 ใบ · หรือแจกไฟล์ `worksheet.md` ถ้าทีมกรอกบนเครื่อง
- [ ] เปิด `README.md` (Mermaid DFD) บนจอให้แสดงผลได้ (GitLab / VS Code preview)
- [ ] อ่าน [example-rms-filled.md](example-rms-filled.md) ให้จบ — ใช้ตอบคำถาม "แบบนี้นับไหม?"
- [ ] ก่อนวันสอนถามหัวหน้าทีมแต่ละทีมว่าจะ Map ระบบไหน (ทีมที่ยังไม่มีระบบ → ดูหัวข้อ "ทีมไม่มีระบบให้ Map")
- [ ] นาฬิกาจับเวลาบนจอ (15 นาทีช่วง Workshop)
- [x] ตรวจ Edition ของ OWASP Top 10 แล้ว (2025, ตรวจเมื่อ 10 ธ.ค. 2026 — ดูหมายเหตุ Edition)

## 5.1 STRIDE — 1 ประโยคต่อตัว (3 นาที)

STRIDE = คำถาม 6 ข้อที่ถามกับ **ทุก Entry point** — "ถ้าคนไม่หวังดีอยู่ตรงนี้ เขาจะทำอะไรได้?"

| | Threat | ถามว่า… | ตัวอย่างฝั่ง Developer (Stack ของผู้เรียน) | Control ที่พบบ่อย |
|---|---|---|---|---|
| **S** | Spoofing — ปลอมตัว | "มีใครแอบอ้างเป็นคนอื่นได้ไหม?" | Flutter app เก็บ JWT ใน `SharedPreferences` → เครื่องที่ root แล้วอ่าน token ไปใช้แทนเจ้าของได้ | bcrypt/Argon2, MFA, secure storage, JWT ตรวจ `alg`/`iss`/`aud` |
| **T** | Tampering — แก้ข้อมูล | "แก้ข้อมูลระหว่างทาง หรือแก้ Field ที่ไม่ควรแก้ได้ไหม?" | NestJS DTO ไม่ได้เปิด `whitelist` → ส่ง `"status":"APPROVED"` มาตอนสร้างคำร้องแล้วติดลง DB (mass assignment) | DTO validation + whitelist, HTTPS, conditional update |
| **R** | Repudiation — ปฏิเสธความรับผิดชอบ | "ถ้าเกิดเรื่อง เราพิสูจน์ได้ไหมว่าใครทำ เมื่อไร?" | .NET API อนุมัติเอกสารแต่ไม่ log ว่าใครอนุมัติ → ผู้อนุมัติบอก "ไม่ได้กด" ก็พิสูจน์ไม่ได้ | Audit log (who/what/when) ที่ผู้ใช้แก้ไม่ได้, request id |
| **I** | Information disclosure — ข้อมูลรั่ว | "มีข้อมูลหลุดไปถึงคนที่ไม่ควรเห็นไหม?" | `GET /api/users/15` คืน Entity ทั้งก้อนรวม `password_hash` · error 500 แสดง SQL + stack trace | Response DTO แบบ explicit, generic error, ตรวจสิทธิ์ทุก record |
| **D** | Denial of service — ทำให้ใช้ไม่ได้ | "ทำให้ระบบช้า/ล่ม หรือล็อกคนอื่นออกได้ไหม?" | `GET /api/reports?pageSize=1000000` ดึงทั้งตาราง PostgreSQL · Upload ไฟล์ 2 GB ไม่มี limit | Limit ขนาด body/file/pageSize, rate limit, timeout |
| **E** | Elevation of privilege — ยกระดับสิทธิ์ | "ผู้ใช้ธรรมดาทำสิ่งที่ Admin ทำได้ไหม?" | Next.js ซ่อนปุ่ม "Approve" ฝั่ง UI แต่ API ไม่ได้ตรวจ role → ยิง `POST /approve` ด้วย curl ได้ | ตรวจ role + ownership ฝั่ง server ทุกครั้ง |

**Trust boundary** = เส้นที่ข้อมูล "เปลี่ยนเจ้าของ / เปลี่ยนระดับความเชื่อใจ" — ทุกครั้งที่ข้อมูลข้ามเส้น ต้องตรวจ (validate, authenticate, authorize) ใหม่

หาเส้นง่าย ๆ ด้วยคำถาม 4 ข้อ:

1. ข้อมูลมาจาก **เครื่องผู้ใช้** (Browser, มือถือ) ไหม? → ข้ามเส้น Internet → Server เสมอ (ผู้ใช้แก้ได้ทุกอย่าง รวม Hidden field, Header, JWT ที่ยังไม่ verify)
2. Server คุยกับ **อีก process / อีกเครื่อง** ไหม? (BFF → API, API → PostgreSQL)
3. คุยกับ **ระบบภายนอก** ไหม? (Webhook, Payment, SMS gateway, ระบบของหน่วยงานอื่น)
4. มี **ช่องทางเข้าแบบ Admin/Ops** ไหม? (Swagger, DB port, pgAdmin, GitLab CI variables, SSH)

**5 ประเภท Entry point ที่ Workshop ให้หา** (ประเภทไหนไม่มี ให้เขียนว่า "ไม่มี" — การรู้ว่า "ไม่มี" ก็เป็นข้อมูล)

| ประเภท | ตัวอย่าง | คำถามที่ควรถามก่อน |
|---|---|---|
| Web Form | Login, ฟอร์มยื่นคำร้อง, ช่องค้นหา | Validate ฝั่ง server ด้วยไหม (ไม่ใช่แค่ฝั่ง UI)? |
| API | REST endpoint ที่ Flutter/Next.js เรียก, Swagger | เรียกตรงด้วย curl/Postman โดยไม่ผ่าน UI ได้ไหม? |
| File Upload | แนบ PDF/รูป, Import Excel | ตรวจชนิด/ขนาด? เก็บที่ไหน? เปิดไฟล์ด้วย URL ที่เดาได้ไหม? |
| Webhook | ระบบอื่น POST เข้ามา (inbound) / เรา POST ออกไป (outbound) | Inbound: ตรวจลายเซ็นไหม? Outbound: URL มาจากใคร (SSRF)? ส่งข้อมูลอะไรออกไป? |
| Query Parameter | `?id=`, `?search=`, `?sort=`, `?pageSize=` | เปลี่ยนเลข id แล้วเห็นของคนอื่นไหม (IDOR)? ค่าไปต่อ SQL ตรง ๆ ไหม? |

## 5.2 OWASP Top 10 — ภาพรวม (3 นาที)

> **หมายเหตุ Edition:** ตารางนี้ใช้ **OWASP Top 10:2025** — ตรวจกับเว็บ OWASP แล้วเมื่อ 10 ธ.ค. 2026: เป็นฉบับล่าสุดที่ออกแล้ว (ไม่ใช่ Release Candidate) และชื่อหมวด/ลำดับตรงกับตารางนี้ทั้ง 10 ข้อ (ที่มา: https://owasp.org/www-project-top-ten/ และ https://top10.owasp.org/2025/)
> ฉบับก่อนหน้าคือ 2021 — Juice Shop และบทความเก่าหลายแห่งยังอ้างหมวดแบบ 2021 (เช่น "A03:2021 Injection") ให้บอกผู้เรียนว่าเนื้อหาเหมือนกัน แค่เลขหมวดต่าง

| # | หมวด (2025) | อธิบาย 1 บรรทัด | ตัวอย่างใน Stack ของผู้เรียน |
|---|---|---|---|
| A01 | Broken Access Control | ผู้ใช้ทำ/เห็นสิ่งที่ไม่ได้รับสิทธิ์ (รวม IDOR และ SSRF ซึ่งถูกรวมเข้ามาในฉบับนี้) | เปลี่ยน `/api/requests/12` เป็น `/13` แล้วเห็นคำร้องของคนอื่น |
| A02 | Security Misconfiguration | ค่า config ไม่ปลอดภัย / ค่า default ที่ลืมปิด | Swagger, debug mode, DB port เปิดออก Internet, CORS `*` |
| A03 | Software Supply Chain Failures | Dependency / image / pipeline ถูกแทรกหรือมีช่องโหว่ | npm package ปลอม, Docker image `latest` ที่ไม่ได้ pin, GitLab Runner ถูกยึด (ลงลึกใน Module 7) |
| A04 | Cryptographic Failures | เข้ารหัสผิด/ไม่เข้ารหัส | เก็บ password แบบ MD5, ส่ง token ผ่าน HTTP, JWT secret สั้น |
| A05 | Injection | Input ของผู้ใช้ถูกตีความเป็นคำสั่ง (SQL, OS, XSS) | `$"SELECT ... WHERE name = '{input}'"` ใน .NET, `$queryRawUnsafe` ใน Prisma |
| A06 | Insecure Design | ออกแบบผิดตั้งแต่ต้น แก้ด้วยโค้ดอย่างเดียวไม่ได้ | ไม่มี Workflow 2 คนตรวจสำหรับงานอนุมัติเงิน, ไม่มี rate limit ในการออกแบบ |
| A07 | Authentication Failures | Login / session อ่อนแอ | ไม่มี rate limit, ข้อความ error บอกว่า "email นี้ไม่มีในระบบ", token ไม่หมดอายุ |
| A08 | Software or Data Integrity Failures | เชื่อข้อมูล/โค้ดที่ไม่ได้ตรวจความถูกต้อง | รับ Webhook โดยไม่ตรวจลายเซ็น, auto-update โดยไม่ตรวจ signature |
| A09 | Security Logging & Alerting Failures | ไม่มี log หรือมีแต่ไม่มีใครเห็น/ไม่มีแจ้งเตือน | Login ผิด 1,000 ครั้งไม่มีใครรู้, log อยู่แค่ใน `docker logs` แล้วหายเมื่อ container ถูกลบ |
| A10 | Mishandling of Exceptional Conditions | จัดการ error/กรณีผิดปกติไม่ดี (หมวดใหม่ในฉบับนี้) | error แล้ว "fail open" (ให้ผ่าน), stack trace หลุดไปถึงผู้ใช้, transaction ค้างครึ่งทาง |

ข้อความที่ต้องสื่อ: OWASP Top 10 คือ **รายการ "หมวดที่เจอบ่อย"** ไม่ใช่ Checklist ครบถ้วน — STRIDE ใช้ **หา** ความเสี่ยงในระบบของเรา, OWASP ใช้ **เรียกชื่อ** และหาวิธีแก้มาตรฐาน

## 5.3 จัดลำดับ: Likelihood × Impact (2 นาที)

| คะแนน | Likelihood (โอกาสเกิด) — *ให้ Developer ช่วยตอบ* | Impact (ผลกระทบ) — *ให้ Manager ช่วยตอบ* |
|---|---|---|
| **1** ต่ำ | ต้องเป็นคนใน + มีสิทธิ์สูง + ความรู้เฉพาะ หรือมี control ที่ได้ผลอยู่แล้ว | กระทบผู้ใช้คนเดียว/ข้อมูลไม่ลับ กู้คืนได้ในไม่กี่นาที |
| **2** กลาง | ผู้ใช้ที่ Login แล้วทำได้ หรือต้องอาศัยค่า config ที่ "อาจ" ลืมเปลี่ยน | ข้อมูลภายในรั่ว, ระบบหยุดบางส่วนเป็นชั่วโมง, ต้องรายงานผู้บังคับบัญชา |
| **3** สูง | ใครก็ได้ที่เข้าถึง URL/เครือข่ายทำได้ด้วย Browser/curl/script สำเร็จรูป | ข้อมูลส่วนบุคคล/การเงินรั่วจำนวนมาก, อนุมัติปลอม, ระบบล่มทั้งวัน, เสียชื่อเสียงองค์กร |

**Score = L × I** (1–9)

| Score | ทำอะไร |
|---|---|
| 6–9 | แก้ก่อน — ใส่ Sprint ถัดไป / ก่อนขึ้น Production |
| 3–4 | วางแผนแก้ + เพิ่ม Test/Monitoring |
| 1–2 | ยอมรับได้ — **เขียนเหตุผลไว้** (Accept risk ต้องมีคนรับผิดชอบ) |

**คะแนนเท่ากัน** → เลือกตามลำดับ: (1) Impact สูงกว่า (2) เข้าถึงได้โดยไม่ต้อง Login (3) แก้ถูกกว่า/เร็วกว่า
ย้ำ: ตัวเลขไม่ต้องแม่นยำ — จุดประสงค์คือ **ทีมคุยกันจนเห็นตรงกัน** ว่าอะไรต้องทำก่อน

**Demo บนจอ (30 วินาที)** — RMS: "Swagger `/api/docs` เปิดเป็นค่า default แม้ compose ตั้ง `NODE_ENV=production`" → ใครก็เปิดได้ (L3) × เห็นแผนที่ API ทั้งหมด แต่ยังต้องมี token ถึงจะเรียกได้ (I2) = **6** → อยู่ในกลุ่ม "แก้ก่อน"

## 5.4 Workshop (15 นาที)

คำสั่งที่อ่านให้ทีมฟัง:

> "แต่ละทีมกรอก Worksheet สำหรับ **ระบบที่ทีมดูแลอยู่จริง** — วาดภาพระบบ, หา Entry point ให้ครบ 5 ประเภท, ไล่ STRIDE, ให้คะแนน แล้วเลือก Top 3 ที่ทีมอยากรู้ว่าแฮกได้จริงไหม — Module 6 เราจะลองแฮก Juice Shop แล้วกลับมาเทียบกับ Top 3 นี้"

### Facilitation สำหรับทีมผสม Deputy Director / Manager / Officer

- **แบ่งบทบาทในทีมให้ชัดตั้งแต่นาทีแรก**: Developer/Officer = วาดภาพ + หา Entry point + ให้ Likelihood · Manager/Deputy Director = ระบุ Sensitive data + ให้ Impact + เป็น Owner ของ Top 3 — ทุกคนมีงานทำ และแต่ละคนตอบในเรื่องที่ตัวเองรู้ดีที่สุด
- **กัน "เสียงของผู้อาวุโสชนะ" (HiPPO)**: ให้แต่ละคนเขียนคะแนน L และ I ของตัวเองก่อน แล้วเปิดพร้อมกัน — ต่างกันเกิน 1 ค่อยคุย
- **No blame**: ความเสี่ยงที่เจอคือ "ของระบบ" ไม่ใช่ "ของคนเขียน" — ผู้สอนพูดตัวอย่างความเสี่ยงของ RMS ก่อน (ระบบของผู้สอนเองก็มี) เพื่อให้ทีมกล้าพูด
- **อย่าแก้ระหว่าง Workshop**: Developer มักเริ่มคุยวิธีแก้ — ให้จดในคอลัมน์ "Next step" แล้วไปต่อ
- **ถ้าทีมเงียบ**: ถามทีละ Entry point — "หน้า Login ของระบบนี้ ถ้าผมลองรหัสผ่าน 10,000 ครั้ง จะเกิดอะไร?"
- **ถ้าทีมบอกว่า "ระบบเราอยู่ในเครือข่ายภายใน ไม่เสี่ยง"**: ถามว่า "เจ้าหน้าที่ทุกคนในเครือข่ายควรเห็นข้อมูลทุกอย่างไหม? เครื่องในเครือข่ายติด Malware ได้ไหม?" → Insider/เครื่องที่ถูกยึดก็คือ Attacker (ให้ L อย่างน้อย 2)
- **ถ้าทีมไม่แน่ใจว่าโค้ดทำจริงไหม**: เขียน "?" ในช่อง Existing control แล้วใส่ "ตรวจโค้ด" เป็น Next step — ตอบตรงว่าไม่รู้ ดีกว่าเดา (ตัวอย่าง RMS ทุกข้ออ้างไฟล์จริง)
- **Worksheet เป็นข้อมูลลับ**: Worksheet ที่กรอกแล้วคือ "แผนที่ช่องโหว่" ของระบบรัฐวิสาหกิจ — ห้ามเขียน IP จริง, password, secret, ชื่อ server ภายใน · ห้ามโพสต์รูปลงกลุ่มแชตสาธารณะ · เก็บไว้กับทีม (ใช้อีกครั้งใน Module 6) และทำลายเมื่อไม่ใช้

### ทีมไม่มีระบบให้ Map

เลือกตามลำดับ:

1. **รวมกับทีมอื่น** ที่ทำระบบใกล้เคียง (ดีที่สุด — ได้ระบบจริง)
2. **Map ระบบ RMS** ใน repo นี้ — ให้ดู DFD + Entry points ใน `README.md` (ไม่ต้องอ่านโค้ด) · ผู้สอนใช้ `example-rms-filled.md` เป็นเฉลยตอน Share (**ห้ามแจกก่อน**)
3. **ระบบสมมติ** (ตัวอย่างเพื่อการอบรมเท่านั้น): "ระบบจองรถส่วนกลาง" — เจ้าหน้าที่จองรถผ่าน Web (Next.js) และ Flutter app · หัวหน้าอนุมัติ · แนบใบขออนุญาต (PDF) · ส่งแจ้งเตือนออกไปที่ระบบแชตผ่าน Webhook · ค้นหาประวัติการจองด้วย `?driver=&from=&to=` → ครบทั้ง 5 ประเภท Entry point
4. **Map OWASP Juice Shop** (ระบบที่จะแฮกใน Module 6) จากหน้าเว็บที่เห็น — ได้เตรียมตัวไปด้วย

## 5.5 Share + สะพานไป Module 6 (5 นาที)

- ทีมละ ≤ 60 วินาที: "Top 1 ของเราคือ … คะแนน L … × I … เพราะ …"
- ผู้สอนจับกลุ่มบนกระดาน: ถ้าหลายทีมได้ Top 1 หมวดเดียวกัน (มักเป็น A01 Access Control / A02 Misconfiguration / A07 Authentication) = ประเด็นระดับองค์กร ไม่ใช่ระดับทีม
- ปิด: "**เก็บ Worksheet ไว้** — ช่องขวาสุด *Module 6 challenge that matches* ยังว่าง ตอนจบ Juice Shop เราจะกลับมาเติมว่า Challenge ไหนคือความเสี่ยงเดียวกับ Top 3 ของทีม"

### ข้อมูลสำหรับ Wrap-up ของ Module 6

- Top 3 ใช้รหัส **T1, T2, T3** และแต่ละข้อมีหมวด OWASP 2025 กำกับ → ผู้สอน Module 6 จับคู่ Challenge ตามหมวดได้ทันที
- Challenge ของ Juice Shop จัดหมวดตาม OWASP ใน Score Board (มีตัวกรองตามหมวด) — ระวังว่าอาจยังใช้เลขหมวดแบบ 2021 ให้จับคู่ด้วย **ชื่อหมวด** ไม่ใช่เลข
- ตัวอย่างการจับคู่ของ RMS อยู่ท้าย `example-rms-filled.md` (ชื่อ Challenge เป็น "ผู้สมัคร" ที่ต้องตรวจกับ Score Board ของ Juice Shop version ที่ใช้จริง)

## ข้อผิดพลาดที่พบบ่อย (และวิธีแก้ทันทีระหว่างเดินดูโต๊ะ)

| เห็นบน Worksheet | พูดว่า |
|---|---|
| Entry point มีแต่ "หน้าเว็บ" | "API ที่หน้าเว็บเรียก เรียกตรงด้วย curl ได้ไหม? นั่นคืออีก Entry point" |
| ลืม Entry point ฝั่ง Ops | "DB port, Swagger, pgAdmin, GitLab CI ใครเข้าถึงได้บ้าง?" |
| ทุกข้อ Score 9 | "ถ้าทุกข้อด่วน = ไม่มีข้อไหนด่วน — Likelihood 3 ต้องเป็น 'ใครก็ทำได้ด้วย Browser'" |
| Top 3 เป็นสิ่งที่มี Control อยู่แล้วและได้ผล | "ความเสี่ยงที่เหลือหลังมี Control (Residual risk) ยังสูงไหม? ถ้าไม่ ให้ลด L" |
| Top 3 เป็น "ไม่มี Security" แบบกว้าง ๆ | "ระบุ Entry point + สิ่งที่ Attacker ทำ 1 ประโยค เช่น 'User เปลี่ยน id ใน URL แล้วเห็นเอกสารคนอื่น'" |

---
Edition OWASP ที่ใช้: Top 10:2025 (ตรวจกับ https://top10.owasp.org/2025/ แล้วเมื่อ 10 ธ.ค. 2026) · ถัดไป: [Worksheet](worksheet.md) · [ตัวอย่าง RMS](example-rms-filled.md) · Module 6 (Juice Shop)
