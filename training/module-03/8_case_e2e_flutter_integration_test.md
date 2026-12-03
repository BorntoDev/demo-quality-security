# Case 8 — Flutter integration_test: False Positive · หัวข้อ 3.4

| | |
|---|---|
| **ทดสอบอะไร** | App จริง + API จริง: Login เป็น `user@example.com` แล้วต้องเห็น Dashboard — แต่ Assertion เดิม `find.textContaining('Welcome back')` **หลวมเกินไป**: หน้า Login ก็มีหัวข้อ "Welcome back" อยู่แล้ว → Test **Pass แม้ Password ผิด** (False Positive) |
| **ไฟล์ Test** | `apps/mobile/integration_test/app_test.dart` (ต้นฉบับ — False Positive) · เฉลย: `apps/mobile/integration_test/app_strict_test.dart` |
| **รัน** | `cd apps/mobile && flutter test integration_test/app_test.dart -d <device> --dart-define=API_BASE_URL=<url>` |

## เตรียม

- ระบบต้องรันและ Seed แล้ว (ดู [Case 7](7_case_e2e_playwright.md))
- เลือก Device + URL ของ API:

| Device | `-d` | `API_BASE_URL` |
|---|---|---|
| Android Emulator | `emulator-5554` (ดู `flutter devices`) | `http://10.0.2.2:4000/api` |
| iOS Simulator / Desktop | id จาก `flutter devices` | `http://localhost:4000/api` |
| ไม่มี Emulator (ใช้ได้บน Linux / CI) | `flutter-tester` | `http://127.0.0.1:4000/api` (ใช้ `localhost` แล้วต่อไม่ได้ในเครื่องทดสอบของเรา) |

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รัน `app_test.dart` ด้วย Password ถูก | **Pass** — `+1: All tests passed!` |
| 2 | รันซ้ำด้วย Password ผิด: เพิ่ม `--dart-define=E2E_PASSWORD=wrong-password` | **ยัง Pass!** — `+1: All tests passed!` ← นี่คือ False Positive (หน้าจอจริงยังอยู่ที่ Login และมี Error) |
| 3 | ดูสาเหตุ: หน้า Login มี `Text('Welcome back')` และ Dashboard มี `'Welcome back, Uma'` — `textContaining('Welcome back')` เจอทั้งคู่ | — |
| 4 | **แก้ Test** ให้เจาะจง (ดูเฉลยด้านล่าง) แล้วรันด้วย Password ผิด | **Fail** — `Expected: no matching candidates` · `Actual: _TextWidgetFinder:<Found 1 widget with text "Welcome back"` |
| 5 | รันด้วย Password ถูก | **Pass** — `+1: All tests passed!` |

## เฉลย

แทนบรรทัด `expect(find.textContaining('Welcome back'), findsOneWidget);` ด้วย (เหมือนใน `app_strict_test.dart`):

```dart
// 1) หัวข้อ 'Welcome back' ของหน้า Login ต้องหายไป  2) ต้องเห็นข้อความบน Dashboard ของ user@example.com (Seed)
expect(find.text('Welcome back'), findsNothing);
expect(find.text('Welcome back, Uma'), findsOneWidget);
```

รันเฉลยได้ทันที: `flutter test integration_test/app_strict_test.dart -d <device> --dart-define=API_BASE_URL=<url>` → Password ถูก = **Pass**, `--dart-define=E2E_PASSWORD=wrong-password` = **Fail**

**สิ่งที่ได้เรียนรู้:** ทุก Test ควร "เห็นมัน Fail" อย่างน้อยครั้งหนึ่ง — ถ้าทำให้ Flow ผิดแล้ว Test ยัง Pass แปลว่า Test ไม่ได้ทดสอบอะไร · Assert ทั้ง "สิ่งที่ต้องหายไป" (หน้าเดิม) และ "สิ่งที่ต้องปรากฏ" (หน้าใหม่) · Text ที่ใช้ Assert ต้องไม่ซ้ำกับหน้าก่อนหน้า

## คืนค่า

- ถ้าแก้ `app_test.dart` ตามเฉลยในเครื่องตัวเอง ให้คืนค่าด้วย `git checkout -- apps/mobile/integration_test/app_test.dart` (ต้นฉบับเก็บ False Positive ไว้ให้รุ่นต่อไปได้ลอง)

---
ผลด้านบนมาจากการรันจริงใน Cloud sandbox ของผู้จัดทำ ด้วย `-d flutter-tester` และ `API_BASE_URL=http://127.0.0.1:4000/api` กับระบบที่ Seed แล้ว (ยังไม่ได้รันบน Android Emulator / iOS Simulator) · ก่อนหน้า: [Case 7](7_case_e2e_playwright.md)
