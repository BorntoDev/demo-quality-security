# Case 5 — Conditional Rendering (Flutter) · หัวข้อ 3.3

| | |
|---|---|
| **ทดสอบอะไร** | Role × Status บนหน้า Request Detail: ปุ่ม Approve / Reject แสดง**เฉพาะ Admin + Pending** · User ไม่เห็น (ทุก Status) · Admin + Approved / Rejected ไม่เห็น |
| **ไฟล์ Test** | `apps/mobile/test/features/requests/request_detail_screen_test.dart` (Helper: `test/helpers/fakes.dart` — `signedInAs()`, `buildAppWithAuth()`, `buildRequest()`) |
| **โค้ดที่ถูกทดสอบ** | `lib/features/requests/presentation/request_detail_screen.dart` · กฎ: `canReview()` ใน `lib/features/requests/domain/request_rules.dart` |
| **รัน** | `cd apps/mobile && flutter test test/features/requests/request_detail_screen_test.dart` |

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รันคำสั่งด้านบน | **Pass** — `+6: All tests passed!` |
| 2 | **แก้ Test**: ใน Test "Admin sees Approve and Reject…" เปลี่ยน `RequestStatus.pending` เป็น `RequestStatus.approved` | **Fail** — `Actual: _TextWidgetFinder:<Found 0 widgets with text "Approve": []>` |
| 3 | คืนค่า | **Pass** 6/6 |
| 4 | **แก้ App**: ใน `canReview()` ลบ `&& request.status == RequestStatus.pending` (เหลือ `user.isAdmin;`) | **Fail** 2 tests — `Admin does not see … when status is Approved` / `… Rejected` — `Expected: no matching candidates` · `Found 1 widget with text "Approve"` |
| 5 | ใส่เงื่อนไขคืน | **Pass** 6/6 |

**สิ่งที่ได้เรียนรู้:** ใช้ `findsNothing` ยืนยันว่า "ไม่มี" ปุ่ม · วน `for` สร้าง Test ทุก Status · ต้อง `await tester.pumpAndSettle()` ให้โหลดข้อมูลเสร็จก่อน Assert (ระหว่าง Loading ไม่มีปุ่มอยู่แล้ว — Assert เร็วไปจะได้ผลหลอก)

## เฉลย / คืนค่า

- Test ต้นฉบับคือเฉลย — จบด้วย **Pass 6/6**
- `git diff -- apps/mobile` ต้องว่าง

---
ผลด้านบนมาจากการรันจริงใน Cloud sandbox ของผู้จัดทำ (Flutter 3.50.1) · ก่อนหน้า: [Case 4](4_case_flutter_form_validation.md) · ถัดไป: [Case 6](6_case_flutter_mock_service_async.md)
