# Case 8 — Flutter integration_test · หัวข้อ 3.4

| | |
|---|---|
| **ทดสอบอะไร** | เปิดแอปจริง Login เป็น `user@example.com` กับ API จริง แล้วต้องเห็น Dashboard |
| **ไฟล์ Test** | `apps/mobile/integration_test/app_test.dart` |

## เตรียม

ระบบต้องรันและ Seed แล้ว (ทำแล้วใน [Case 7](7_case_e2e_playwright.md))

## รัน

รูปแบบคำสั่ง:

```bash
flutter test integration_test/app_test.dart -d <device> --dart-define=API_BASE_URL=<url>
```

| ส่วน | คืออะไร | ใน Workshop นี้ใช้ |
|---|---|---|
| `<device>` | อุปกรณ์ที่ใช้รันแอปตอน Test (ค่าหลัง `-d`) เช่น Emulator, Simulator หรือ `flutter-tester` | `flutter-tester` — รันแบบไม่เปิดหน้าจอ ไม่ต้องมี Emulator / Simulator |
| `<url>` | ที่อยู่ของ API ที่แอปจะเรียก (ส่งเข้าแอปผ่าน `--dart-define=API_BASE_URL=`) | `http://127.0.0.1:4000/api` (ใช้ `127.0.0.1` ไม่ใช้ `localhost`) |

ใส่ค่าแล้วจะได้คำสั่งที่ใช้จริง (รันใน `apps/mobile`):

```bash
cd apps/mobile
flutter test integration_test/app_test.dart -d flutter-tester --dart-define=API_BASE_URL=http://127.0.0.1:4000/api
```

ผลที่ต้องเห็น: `+1: All tests passed!`

## Test ตรวจอะไร

หลังกด Log in ต้องอยู่ที่ Dashboard จริง:

```dart
expect(find.text('Welcome back'), findsNothing);        // หัวข้อของหน้า Login ต้องหายไป
expect(find.text('Welcome back, Uma'), findsOneWidget); // ต้องเห็นข้อความบน Dashboard
```

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รันคำสั่งด้านบน | **Pass** — `+1: All tests passed!` |
| 2 | รันซ้ำโดยต่อท้าย `--dart-define=E2E_PASSWORD=wrong-password` | **Fail** — `Expected: no matching candidates` · `Actual: _TextWidgetFinder:<Found 1 widget with text "Welcome back"` (ยังค้างที่หน้า Login) |

---
ก่อนหน้า: [Case 7](7_case_e2e_playwright.md)
