# Case 1 — Refactoring with Confidence (4.1 Code Quality Fundamentals)

**ทดสอบ / ทำอะไร:** Code ที่มี Smell (Before) กับ Code ที่ Refactor แล้ว (After) ผ่าน **Test ชุดเดียวกัน** — เปลี่ยนโครงสร้างได้โดยไม่เปลี่ยนพฤติกรรม เพราะ Test ตรวจ *Behavior* ไม่ใช่ Implementation (Module 3)

**ไฟล์:**
- `training/module-04/examples/src/01-review-sla/before.ts` — Long Method, Magic Number (`172800000`), `if` ซ้อน 4 ชั้น, ชื่อ `a`/`b`/`t`/`d`
- `training/module-04/examples/src/01-review-sla/after.ts` — Named Constant, Guard Clause, ฟังก์ชันเล็ก (มี comment `👉 ลองทำ (Case 1)`)
- `training/module-04/examples/src/01-review-sla/review-sla.test.ts` — `describe.each([before, after])` รัน test เดียวกันกับทั้งสองเวอร์ชัน

**รัน:**
```bash
cd training/module-04/examples
npm install
npm test
```

## ลองทำ

1. `npm test` → **Pass**: `Tests  40 passed (40)` (3 ตัวอย่าง × 2 เวอร์ชัน)
2. เปิด `before.ts` นับ Smell ก่อน แล้วเปิด `after.ts` เทียบ — สังเกตว่า Test ไม่ได้เรียกฟังก์ชันภายในอย่าง `pendingSlaOf()` เลย
3. ใน `after.ts` ตรง comment `👉 ลองทำ (Case 1)` เปลี่ยน `if (waitedHours >= REVIEW_SLA_HOURS) {` เป็น `>` แล้ว `npm test` → **Fail**:
   ```text
   × classifies pending requests at the SLA boundaries (40 h = due soon, 48 h = overdue)
   AssertionError: expected { onTrack: 1, dueSoon: 3, …(5) } to match object { onTrack: 1, dueSoon: 2, overdue: 2 }
   Tests  1 failed | 39 passed (40)
   ```
   Test จับการเปลี่ยน *พฤติกรรม* ที่ขอบเขต 48 ชม. ได้ทันที
4. แก้กลับเป็น `>=` → `npm test` → **Pass** `40 passed`
5. (ทำเพิ่ม) Refactor `src/02-csv-export/before.ts` เองทีละขั้น — Extract `escapeCsvField()` → นิยาม Column ครั้งเดียว — รัน `npm test` หลังทุกขั้น แล้วเทียบกับ `after.ts`

## ผลที่ควรเห็น

| ตัวอย่าง | Smell ใน Before | Refactoring ใน After | SonarQube (Case 2) |
|---|---|---|---|
| `01-review-sla` | Long Method, Magic Number, Nested Condition, Unclear Naming | Rename, Extract Constant, Extract Function, Guard Clause | Cognitive Complexity 32 → 4 |
| `02-csv-export` | Duplicated Code (escape CSV 5 จุด) | Extract Function + Column definitions (DRY) | CPD ไม่เห็น (สั้นกว่าเกณฑ์) |
| `03-god-class` | God Class `RequestManager` (validation, สิทธิ์, storage, e-mail, dashboard) | Extract Class → `request-rules`, `request-permissions`, `request-store`, `request-mailer`, `request-service` (โครงเดียวกับ `apps/api/src/requests/`) | Duplicated lines 22 → 0 |

Test ของ God Class 10 ข้อไม่ต้องแก้เลยตอนแยกเป็น 5 ไฟล์ เพราะเรียกผ่าน `RequestWorkflow` (public contract) เท่านั้น — ดู anti-pattern ที่ผูกกับ Implementation ใน `training/module-03/refactoring-demo/`

ขั้นตอน Refactor ที่ใช้: Test เขียวก่อนเริ่ม → เปลี่ยนทีละขั้นเล็ก (Rename → Extract Constant → Extract Function → Guard Clause → Extract Class) → รัน Test ทุกขั้น (แดงเมื่อไรย้อนขั้นล่าสุด) → Commit Refactoring แยกจาก Feature

## เฉลย / คืนค่า

- เฉลยของทุกตัวอย่างคือไฟล์ `after.ts` / `03-god-class/after/`
- คืนค่า: `git checkout -- training/module-04/examples/src` แล้ว `npm test` → 40 passed

> Verified ในการเตรียมงาน (cloud sandbox, Node 24, Vitest 4.1.12): ผลข้อ 1, 3, 4 ตามที่แสดงด้านบน
