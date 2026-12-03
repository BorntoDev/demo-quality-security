# Case 6 — Mock Service & Async (Flutter) · หัวข้อ 3.3

| | |
|---|---|
| **ทดสอบอะไร** | ระหว่าง Submit ปุ่มเป็น `Submitting…` และ **Disabled** · สำเร็จ → เปิดหน้า Request Detail พร้อมข้อความ `Request submitted. An admin will review it soon.` · ล้มเหลว → แสดง Error banner (`ApiException.serverMessage`) และกดใหม่ได้ · แตะซ้ำระหว่าง Loading → เรียก API **ครั้งเดียว** · (เสริม) Retry หลัง Error |
| **ไฟล์ Test** | `apps/mobile/test/features/requests/create_request_screen_api_test.dart` (Helper: `test/helpers/fakes.dart` — `StubRequestsRepository`) |
| **โค้ดที่ถูกทดสอบ** | `apps/mobile/lib/features/requests/presentation/create_request_screen.dart` |
| **รัน** | `cd apps/mobile && flutter test test/features/requests/create_request_screen_api_test.dart` |

> Repository เป็น Stub — `Completer<RequestItem>()` ที่ไม่ Complete ทำให้หน้าจอค้างอยู่ใน Loading state ให้ Test ตรวจได้

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รันคำสั่งด้านบน | **Pass** — `+5: All tests passed!` |
| 2 | **แก้ Test**: ใน Test 1 พิมพ์ `'Submitting...'` (จุด 3 ตัว) แทน `'Submitting…'` | **Fail** — `Found 0 widgets with text "Submitting..."` |
| 3 | คืนค่า | **Pass** 5/5 |
| 4 | **แก้ App**: ใน `create_request_screen.dart` เปลี่ยน `onPressed: _isSubmitting ? null : _submit,` เป็น `onPressed: _submit,` | **Fail** 1 test — `disables Submit button while submitting` — `Expected: false` · `Actual: <true>` (Test "calls the API only once" ยัง Pass เพราะมี `if (_isSubmitting) return;` กันอีกชั้น) |
| 5 | **แก้ App ต่อ**: ลบ `if (_isSubmitting) return;` ใน `_submit()` ด้วย | **Fail** 2 tests — เพิ่ม `calls the API only once…` — `Expected: an object with length of <1>` · `Which: has length of <2>` |
| 6 | แก้คืนทั้งสองจุด | **Pass** 5/5 |
| 7 | **แก้ App**: ลบบรรทัด `MessageBanner.error(_error!),` | **Fail** 2 tests — `shows the error message when the API fails` และ `allows retry…` — `Found 0 widgets with text "Something went wrong on our side. Please try…"` |
| 8 | ใส่คืน | **Pass** 5/5 |

**สิ่งที่ได้เรียนรู้:** การกันกดซ้ำมี 2 ชั้น (ปุ่ม Disabled + Guard ใน `_submit`) — Test แต่ละตัวจับคนละชั้น · ใช้ `tester.pump()` (เฟรมเดียว) เมื่ออยากเห็น Loading และ `pumpAndSettle()` เมื่อต้องรอ Navigation จบ

## เฉลย / คืนค่า

- Test ต้นฉบับคือเฉลย — จบด้วย **Pass 5/5**
- `git diff -- apps/mobile` ต้องว่าง

---
ผลด้านบนมาจากการรันจริงใน Cloud sandbox ของผู้จัดทำ (Flutter 3.50.1) · ก่อนหน้า: [Case 5](5_case_flutter_conditional_rendering.md) · ถัดไป: [Case 7](7_case_e2e_playwright.md)
