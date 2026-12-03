# Case 4 — Form Validation (Flutter) · หัวข้อ 3.3

| | |
|---|---|
| **ทดสอบอะไร** | หน้า "New request" บน Mobile — กฎเดียวกับ Web (Case 1): Title ว่าง → `Title is required` · Description ว่าง → `Description is required` · Title มีแต่ Space → Error และ**ไม่เรียก API** · Form ถูกต้อง → เรียก `create()` 1 ครั้งด้วยค่าที่กรอก |
| **ไฟล์ Test** | `apps/mobile/test/features/requests/create_request_screen_validation_test.dart` (Helper: `test/helpers/fakes.dart`, `test/helpers/test_app.dart`) |
| **โค้ดที่ถูกทดสอบ** | `lib/features/requests/presentation/create_request_screen.dart` · กฎ + ข้อความ: `lib/features/requests/domain/request_rules.dart` |
| **รัน** | `cd apps/mobile && flutter test test/features/requests/create_request_screen_validation_test.dart` |

> ครั้งแรก: `cd apps/mobile && flutter pub get` — `StubRequestsRepository` (ใน `fakes.dart`) จดทุกการเรียก `create()` ไว้ใน `createCalls`

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รันคำสั่งด้านบน | **Pass** — `+4: All tests passed!` |
| 2 | **แก้ Test**: ใน Test 1 แก้ `find.text('Title is required')` เป็น `'Title is required!'` | **Fail** — `Expected: exactly one matching candidate` · `Actual: _TextWidgetFinder:<Found 0 widgets with text "Title is required!": []>` |
| 3 | คืนค่า | **Pass** 4/4 |
| 4 | **แก้ App**: ใน `request_rules.dart` แก้ `titleRequired = 'Title is required'` เป็น `'Title is needed'` | **Fail** 2 tests (Test 1, Test 3) — `Found 0 widgets with text "Title is required"` · `Some tests failed.` |
| 5 | แก้คืน | **Pass** 4/4 |
| 6 | **แก้ App**: ใน `validateTitle` เปลี่ยน `value?.trim() ?? ''` เป็น `value ?? ''` | **Fail** 1 test — `does not call the API when form is invalid` |
| 7 | ใส่ `.trim()` คืน | **Pass** 4/4 |

**สิ่งที่ได้เรียนรู้:** Widget test หา Widget จากข้อความที่ผู้ใช้เห็น (`find.text`, `find.widgetWithText(TextFormField, 'Title')`) · ต้อง `await tester.pump()` หลัง `tap` เพื่อให้ Error แสดง · ข้อความ Error ใช้ชุดเดียวกับ API / Web

## เฉลย / คืนค่า

- Test ต้นฉบับคือเฉลย — จบด้วย **Pass 4/4**
- `git diff -- apps/mobile` ต้องว่าง

---
ผลด้านบนมาจากการรันจริงใน Cloud sandbox ของผู้จัดทำ (Flutter 3.50.1) · ก่อนหน้า: [Case 3](3_case_web_mock_api_async.md) · ถัดไป: [Case 5](5_case_flutter_conditional_rendering.md)
