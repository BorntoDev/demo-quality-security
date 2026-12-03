<!-- CASE 5 — Human review of MR RMS-142 (training/module-04/5_case_mr_human_review.md) -->
<!-- 👉 ลองทำ (Case 5): คัดลอกไฟล์นี้ไปไว้นอก repo หรือเขียนแล้วอย่า commit — เติม Comment ใต้แต่ละหมวด
     รูปแบบ: `ไฟล์:บรรทัด — [Blocking|Suggestion|Question|Nitpick] ปัญหา → ผลกระทบ → ข้อเสนอ`
     อ่านคู่กับ workshop/requirement.md และ code-review-checklist.md -->

# Review: RMS-142 — Overdue requests for admins

## 0. MR description ตรงกับความจริงไหม
<!-- 👉 ลองทำ (Case 5): checkbox ไหนใน workshop/mr-description.md ที่ไม่จริง? ตรวจด้วย npm run lint / อ่านโค้ด -->

## 1. Business Logic — ตรง Acceptance Criteria ทุกข้อไหม
<!-- 👉 ลองทำ (Case 5): AC1 บอก "เฉพาะ PENDING" — เงื่อนไขสถานะในโค้ดทำแบบนั้นจริงไหม? -->

## 5. Error Handling — `days` ผิดได้ 400 ไหม
<!-- 👉 ลองทำ (Case 5): ถ้าเรียก ?days=abc หรือ ?days=0 จะได้อะไร? -->

## 6. Performance — ยังเร็วไหมกับ 10,000 รายการ
<!-- 👉 ลองทำ (Case 5): query กรองใน Database หรือใน JavaScript? มี limit 50 ตาม AC3 ไหม? -->

## 7. Security — ใครเรียก endpoint นี้ได้
<!-- 👉 ลองทำ (Case 5): เทียบกับ endpoint อื่นใน requests.controller.ts และ requests.service.ts -->

## 8. Testing — มี test ของพฤติกรรมใหม่ไหม

## 2–4. Correctness / Readability / Maintainability

## สรุป: Merge / Request changes เพราะ…
