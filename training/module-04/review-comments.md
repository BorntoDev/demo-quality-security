# การเขียน Review Comment — Constructive Feedback

> ใช้คู่กับ [`code-review-checklist.md`](code-review-checklist.md) · ฝึกใน [Case 3](3_case_code_review_small_diff.md) และ [Case 5](5_case_mr_human_review.md)

## ป้ายกำกับ (Comment Labels)

ขึ้นต้นทุก Comment ด้วยป้าย เพื่อให้ผู้เขียน MR รู้ทันทีว่าต้องทำอะไร (แนวคิดเดียวกับ [Conventional Comments](https://conventionalcomments.org/))

| ป้าย | ความหมาย | ผู้เขียน MR ต้อง… | ตัวอย่างเรื่อง |
|---|---|---|---|
| **[Blocking]** | ต้องแก้ก่อน Merge — bug, ผิด requirement, security, ข้อมูลเสียหาย, ไม่มี test ของ logic สำคัญ | แก้ หรืออธิบายจนผู้ Review ยอมรับ แล้ว resolve thread | ไม่ตรวจสิทธิ์, filter สถานะผิด, โหลดทั้งตาราง |
| **[Suggestion]** | ควรปรับ ทำให้ดีขึ้น แต่ไม่ขวางการ Merge | ตัดสินใจเอง (แก้ตอนนี้ / เปิด Issue / ไม่แก้พร้อมเหตุผล) | แยกฟังก์ชัน, ใช้ constant ที่มีอยู่ |
| **[Question]** | ผู้ Review ไม่แน่ใจ — ถามเพื่อเข้าใจ ไม่ใช่ประชด | ตอบ (และเพิ่ม comment ในโค้ด/เอกสารถ้าคนอื่นก็น่าจะสงสัย) | "ถ้า `days=0` ควรได้อะไร?" |
| **[Nitpick]** | เรื่องเล็ก รสนิยม ไม่สำคัญ | จะแก้หรือไม่ก็ได้ | ชื่อตัวแปร, คำใน comment |
| *(Praise)* | ชมสิ่งที่ทำได้ดี | — | "แยก rule เป็น pure function ทำให้ test ง่ายมาก" |

กติกาเพิ่มเติม

- **Blocking ต้องมีเหตุผล** ที่ผูกกับ requirement, ความเสี่ยง หรือมาตรฐานของทีม — ไม่ใช่ความชอบส่วนตัว
- **Comment ที่โค้ด ไม่ใช่ที่คน** ("โค้ดนี้คืน 200 เมื่อ…" ไม่ใช่ "คุณเขียนผิด")
- **ทำให้ทำตามได้**: บอก *ปัญหา → ผลกระทบ → ข้อเสนอ* และถ้าเป็นไปได้ให้หลักฐาน (บรรทัด, request ตัวอย่าง, test ที่ fail)
- เรื่องที่เครื่องมือตรวจได้ (format, `===`, unused variable) **ให้เครื่องมือพูด** — ไม่ต้องเขียน comment ทีละจุด แค่ "Lint ยัง fail อยู่ 2 จุด"
- เรื่องใหญ่ที่อยู่นอก scope ของ MR → **[Suggestion]** + เปิด Issue แยก ไม่ขวาง MR นี้

## ตัวอย่าง Comment ที่ไม่ควรใช้ vs ที่เหมาะสม

ตัวอย่างใช้ Code ของ RMS และ `training/module-04/examples/` (ไม่ใช่เฉลยของ Workshop)

| ไม่ควรใช้ (Bad) | เหมาะสม (Good) |
|---|---|
| "ผิด" | **[Blocking]** `GET /api/requests/:id` ตัวใหม่ไม่ได้เรียก `findVisibleRequest()` — `user@example.com` เปิด REQ-0007 ของ `user2@example.com` ได้ (ลอง `curl` แล้วได้ 200) endpoint อื่นคืน 404 เพื่อไม่บอกว่า id มีอยู่ ช่วยใช้ `findVisibleRequest()` และเพิ่ม e2e test "other user → 404" ได้ไหมครับ |
| "ทำไมไม่ใช้ constant??" | **[Suggestion]** `172800000` และ `144000000` (`01-review-sla/before.ts`) อ่านแล้วไม่รู้ว่าคือ 48 ชม. / 40 ชม. — ถ้าตั้งชื่อ `REVIEW_SLA_HOURS` / `DUE_SOON_WINDOW_HOURS` คนถัดไปจะแก้ SLA ได้โดยไม่ต้องคำนวณเอง |
| "Test แล้วยัง?" | **[Question]** ถ้า title มีแต่ space จะเกิดอะไรขึ้นครับ? ผมหา test กรณีนี้ไม่เจอ — มีอยู่ที่อื่นหรือเปล่า |
| "ตัวแปรชื่อแย่มาก" | **[Nitpick]** `a`, `b`, `c` → `onTrack`, `dueSoon`, `overdue`? จะอ่านง่ายขึ้น (ไม่ block) |
| "เขียน God Class แบบนี้ไม่ได้" | **[Suggestion]** `RequestManager` ตอนนี้ดูแลทั้ง validation, สิทธิ์, storage และ e-mail — เพิ่ม rule ใหม่ทีไรต้องแก้ไฟล์นี้ทุกครั้ง ถ้าแยก `RequestMailer` ออกก่อน (ไม่กระทบ test เดิม) MR ถัดไปจะเล็กลงมาก เปิดเป็น Issue แยกก็ได้ครับ |
| "ใช้ reduce สิ" (เป็น Blocking) | **[Nitpick]** ส่วนตัวชอบ `filter().length` มากกว่า `reduce` สำหรับการนับ แต่แบบเดิมก็ถูกต้อง — แล้วแต่คุณเลย |
| "LGTM" (หลังเปิดดู 1 นาที กับ MR 600 บรรทัด) | Approve — อ่าน service, repository และ test ครบ ยังไม่ได้ดู Swagger decorators; 2 Blocking ถูกแก้แล้ว ขอบคุณครับ |
| *(ไม่พูดถึงสิ่งที่ดีเลย)* | *(Praise)* แยก `decideReview()` เป็น pure function แล้ว test ไม่ต้อง mock DB เลย |

## ฝั่งผู้เขียน MR

- ตอบทุก thread: แก้แล้ว (อ้าง commit) / ไม่แก้เพราะ… / เปิด Issue #… แล้ว
- ไม่เห็นด้วยได้ — อธิบายด้วยเหตุผลและหลักฐานเดียวกัน ถ้าตกลงไม่ได้ให้คุยกันตรง ๆ หรือขอความเห็นคนที่สาม
- ผู้ที่ **เปิด** thread เป็นคน resolve เมื่อพอใจ (หรือทีมตกลงกติกาอื่น)

## GitLab Free — ฟีเจอร์ที่ใช้ใน Workshop *(Not verified on GitLab — ไม่มี GitLab instance ในการเตรียมงาน)*

| ฟีเจอร์ | ใช้ทำอะไร | Tier ตามเอกสาร GitLab |
|---|---|---|
| Comment บนบรรทัดใน **Changes** + **Start a review / Submit review** | รวบ comment หลายอันส่งทีเดียว | Free |
| **Suggest changes** (บล็อก ```` ```suggestion ````) | เสนอ code ที่ผู้เขียนกด Apply ได้ | ใช้ได้ใน GitLab ทั่วไป (เอกสารไม่ระบุ tier แยก) |
| **Resolve thread** + Merge check "All threads must be resolved" | ไม่ให้ Merge จนกว่า thread จะปิด | Free |
| **Approve** | แสดงว่าผู้ Review เห็นชอบ | Free = optional (ไม่บังคับ); **Required approvals / approval rules = Premium** |
| Merge check "Pipelines must succeed" | Block Merge เมื่อ CI fail (Module 7) | Free |
