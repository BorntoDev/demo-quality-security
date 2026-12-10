# Case 6 — Validators + `canReview()` ใน `request_rules.dart` (Flutter) · หัวข้อ 1.3

> **ยังไม่ได้รันจริง (Flutter 3.50.2)** — เครื่องที่เตรียมเอกสารมี Flutter 3.47.9 (Dart 3.13.7) แต่ `apps/mobile` ต้องใช้ Flutter 3.50.2 จึงรัน `flutter test` ไม่ได้
> สิ่งที่ตรวจแล้ว: Copy ไฟล์ `request_rules.dart`, `request_models.dart`, `app_user.dart`, `core/formatters.dart` (ไม่แก้) ไปไว้ใน Dart package ชั่วคราว แล้วรัน Test ไฟล์เดียวกันด้วย `dart test` (ให้ `package:flutter_test` re-export `package:test` — `expect`/Matcher ชุดเดียวกัน) + `dart analyze` ด้วย Lint rules ของ `apps/mobile/analysis_options.yaml` (ยกเว้น `flutter_lints` ที่ Resolve ไม่ได้) → No issues · ผลด้านล่างมาจากการรันนั้น — **ตัวเลขเวลา / Format บรรทัดแรกของ `flutter test` จริงอาจต่างเล็กน้อย** ให้ผู้สอนรันยืนยันบนเครื่องที่มี Flutter 3.50.2 ก่อนวันสอน

| | |
|---|---|
| **ทดสอบอะไร** | `validateTitle` — **Happy**: `'New laptop'` → `null` · **Edge**: **150** ตัวพอดี, 150 + Space รอบ ๆ → `null`; `null` (ยังไม่กรอก) → `Title is required` · **Error**: **151** → `Title must be at most 150 characters`; Tab/Newline → `Title is required` · `validateDescription` 2000 / 2001 / Whitespace · `validateRejectionReason` 500 / 501 / `null` / Whitespace · `canReview`: Admin + pending → `true`; Admin + approved/rejected → `false`; User + pending → `false` |
| **ไฟล์ Test** | สร้างเอง: `apps/mobile/test/features/requests/request_rules_workshop_test.dart` (Copy จาก `training/module-01/starters/mobile/test/features/requests/`) |
| **โค้ดที่ถูกทดสอบ** | `apps/mobile/lib/features/requests/domain/request_rules.dart` (ใช้ `AppUser` จาก `features/auth/domain/app_user.dart`, `RequestItem` / `RequestStatus` จาก `features/requests/domain/request_models.dart`) |
| **รัน** | `cd apps/mobile && flutter test test/features/requests/request_rules_workshop_test.dart` |

> ครั้งแรก: `cd apps/mobile && flutter pub get` · กฎและข้อความเหมือน [Case 4](4_case_web_request_form_validation.md) ทุกตัว — ผู้เรียนที่ทำ Case 4 แล้วจะเห็นว่า "แนวคิดเดียวกัน ต่างแค่ Syntax" (`test`/`group`/`expect` ↔ `it`/`describe`/`expect`) · Validator ของ Flutter คืน `null` เมื่อถูกต้อง (Vitest ฝั่ง Web คืน `undefined` / `{}`) · ข้อมูล User ใน Test เป็นตัวอย่าง (`admin@example.com`, `Sample Admin`)

```bash
cp training/module-01/starters/mobile/test/features/requests/request_rules_workshop_test.dart apps/mobile/test/features/requests/
cd apps/mobile
```

## ลองทำ

ผลในคอลัมน์ขวา: **ยังไม่ได้รันจริง (Flutter 3.50.2)** — มาจาก `dart test` ตามหมายเหตุด้านบน

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รันคำสั่งด้านบน (Starter: Test เต็ม 1 ข้อ ที่เหลือ `skip: 'TODO'`) | **Pass** — บรรทัดสุดท้าย `+1 ~10: All tests passed!` (`~` = ข้ามไป) |
| 2 | เขียน Test แทนทุกข้อที่ `skip` (ดู Builder `_requestWithStatus()` ในเฉลยสำหรับ `RequestItem`) แล้วรัน | **Pass** — เฉลยได้ `+17: All tests passed!` |
| 3 | **แก้ App**: ใน `validateTitle` แก้ `if (title.length > RequestLimits.titleMaxLength)` เป็น `>=` แล้วรัน | **Fail** 2 tests — `validateTitle edge case accepts a title of exactly 150 characters [E]` และ `... measures the title after trimming (150 chars + spaces is valid) [E]` — `Expected: null` / `Actual: 'Title must be at most 150 characters'` · บรรทัดสุดท้าย `+15 -2: Some tests failed.` |
| 4 | คืนค่าข้อ 3 แล้วรัน | **Pass** `+17` |
| 5 | **แก้ App**: ใน `canReview` ลบ `&& request.status == RequestStatus.pending` (บรรทัดที่มีคอมเมนต์ `ลองทำ (Case 5)` ของ Module 3) แล้วรัน | **Fail** 2 tests — `canReview hides review for an admin when the request is already APPROVED [E]` / `... REJECTED [E]` — `Expected: false` / `Actual: <true>` · `+15 -2: Some tests failed.` |
| 6 | คืนค่าข้อ 5 แล้วรัน | **Pass** `+17` |
| 7 | **แก้ App**: ใน `validateRejectionReason` แก้ `final reason = value?.trim() ?? '';` เป็น `value ?? ''` แล้วรัน | **Fail** 1 test — `validateRejectionReason treats whitespace-only as missing [E]` — `Expected: 'Rejection reason is required'` / `Actual: <null>` · `+16 -1: Some tests failed.` |
| 8 | คืนค่าข้อ 7 แล้วรันพร้อม Baseline: `flutter test test/features/requests/request_rules_test.dart test/features/requests/request_rules_workshop_test.dart` | **Pass** — `+21: All tests passed!` (Baseline 4 + ของเรา 17) |

Output ของข้อ 3 (จาก `dart test` — ยังไม่ได้รันจริงด้วย Flutter 3.50.2):

```text
00:00 +1 -1: validateTitle edge case accepts a title of exactly 150 characters [E]
  Expected: null
    Actual: 'Title must be at most 150 characters'

  package:matcher                                               expect
  test\features\requests\request_rules_workshop_test.dart 50:9  main.<fn>.<fn>.<fn>

00:00 +1 -2: validateTitle edge case measures the title after trimming (150 chars + spaces is valid) [E]
  Expected: null
    Actual: 'Title must be at most 150 characters'
...
00:00 +15 -2: Some tests failed.
```

Output ของข้อ 7 (จาก `dart test` — ยังไม่ได้รันจริงด้วย Flutter 3.50.2):

```text
00:00 +12 -1: validateRejectionReason treats whitespace-only as missing [E]
  Expected: 'Rejection reason is required'
    Actual: <null>
     Which: not an <Instance of 'String'>
```

วิธีอ่าน: `+15 -2` = ผ่าน 15 พัง 2 · `[E]` ต่อท้ายชื่อ = Test นั้นพัง · `Expected` / `Actual` = คาดว่า / ได้จริง · `request_rules_workshop_test.dart 50:9` = บรรทัดของ `expect`

**สิ่งที่ได้เรียนรู้:** `canReview()` เป็นแค่ UX (ซ่อนปุ่ม) — ถ้าพัง (ข้อ 5) Admin จะเห็นปุ่ม Approve บนคำร้องที่จบแล้ว แต่ API ยังปฏิเสธด้วย `NOT_PENDING` (Case 1) → Unit Test ฝั่ง Mobile ป้องกัน UX ผิด ส่วนความปลอดภัยจริงอยู่ที่ API · กฎเดียวกันอยู่ 3 ที่ (TS API, TS Web, Dart Mobile) ต้องมี Test ครบทั้ง 3 — Test ฝั่งหนึ่งผ่านไม่ได้รับประกันอีกฝั่ง

## เฉลย / คืนค่า

- เฉลย: `training/module-01/solutions/mobile/test/features/requests/request_rules_workshop_test.dart` (17 tests)
- ตรวจว่าคืนค่าครบ: `git diff -- apps/mobile` ต้องว่าง (หรือ `git checkout -- apps/mobile/lib/features/requests/domain/request_rules.dart`)
- ลบไฟล์ที่สร้างเอง (ถ้าไม่เก็บ): `rm apps/mobile/test/features/requests/request_rules_workshop_test.dart`

---
ผลด้านบน: **ยังไม่ได้รันจริง (Flutter 3.50.2)** — ตรวจด้วย `dart test` (Dart 3.13.7, `test` 1.31.1) · ก่อนหน้า: [Case 5](5_case_web_safe_redirect.md) · กลับ: [Instructor Guide](instructor-guide.md)
