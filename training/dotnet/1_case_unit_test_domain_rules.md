# Case 1 — Unit Test Business Rules ด้วย xUnit (.NET) · Module 1

| | |
|---|---|
| **ทดสอบอะไร** | `DecideReview` (Approve/Reject, Reason บังคับ ≤500 หลัง Trim, ห้าม Review ซ้ำ) · `CanTransition` ครบ 9 คู่ · `FormatRequestCode` / `ParseRequestCode` · สิทธิ์ตาม Role/Ownership · Title ≤150, Description ≤2000 |
| **ไฟล์ Test** | `training/dotnet/tests/Rms.Domain.Tests/` — `ReviewRulesTests.cs`, `RequestRulesTests.cs`, `RequestPermissionsTests.cs`, `RequestValidationTests.cs` |
| **โค้ดที่ถูกทดสอบ** | `training/dotnet/src/Rms.Domain/` — `Review.cs`, `RequestRules.cs`, `RequestPermissions.cs`, `RequestValidation.cs` (พอร์ตจาก `apps/api/src/requests/domain/*.ts`) |
| **รัน** | `cd training/dotnet && dotnet test tests/Rms.Domain.Tests` |

> ครั้งแรกต้อง `dotnet restore` (ต่อ Internet หรือใช้ Offline feed — ดู [README](README.md#nuget-packages)) — บรรทัดที่ให้แก้มีคอมเมนต์ `// ลองทำ (Case 1)` กำกับไว้แล้ว

## อ่านก่อนลงมือ (5 นาที)

เปิด `ReviewRulesTests.cs` แล้วสังเกต 4 อย่าง

1. **AAA** — Test แรกมีคอมเมนต์ `// Arrange` `// Act` `// Assert` ให้เห็นชัด (Test ถัดไปเว้นบรรทัดแทน)
2. **ชื่อ Test** = `Method_Scenario_ExpectedResult` เช่น `DecideReview_RejectWithoutReason_ReturnsReasonRequired` — อ่านชื่ออย่างเดียวรู้ว่าพังเพราะอะไร
3. **Happy / Edge / Error** แบ่งเป็น Section
4. **`[Theory]` + `[InlineData]`** — Test เดียวรันหลายค่า: Boundary ของ Reason คือ `499, 500` (ผ่าน) และ `501` (ไม่ผ่าน); xUnit นับแต่ละ `InlineData` เป็น 1 Test → รวม **77 tests**

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รันคำสั่งด้านบน | **Pass** — `Passed!  - Failed:     0, Passed:    77, Skipped:     0, Total:    77` |
| 2 | **แก้ Test**: ใน `ReviewRulesTests.cs` Test `DecideReview_RejectPendingRequestWithReason_...` แก้ `"Budget is used up")` เป็น `"Budget is used up!")` แล้วรัน | **Fail** 1 test — `Assert.Equal() Failure: Values differ` แสดง Record ทั้งก้อน `Expected: ... RejectionReason = Budget is used up! }` / `Actual: ... RejectionReason = Budget is used up }` |
| 3 | คืนค่าข้อ 2 แล้วรัน | **Pass** 77/77 |
| 4 | **แก้ App (off-by-one)**: ใน `Review.cs` เปลี่ยน `reason.Length > RequestLimits.RejectionReasonMaxLength` เป็น `>=` แล้วรัน | **Fail** 2 tests — `DecideReview_ReasonLengthWithinLimit_IsAccepted(length: 500)` และ `DecideReview_ReasonOf500CharsWithSurroundingSpaces_...` — `Assert.Null() Failure: Value of type 'Nullable<ReviewError>' has a value` `Expected: null` `Actual:   ReasonTooLong` |
| 5 | คืน `>` แล้วรัน | **Pass** 77/77 |
| 6 | **แก้ App**: ใน `Review.cs` ลบ `.Trim()` ออกจาก `command.Reason?.Trim()` (เหลือ `command.Reason ?? string.Empty`) แล้วรัน | **Fail** 4 tests — `ReturnsReasonRequired(reason: "   ")` และ `(reason: "\t\n")` → `Expected: ReasonRequired` `Actual:   null`; `...WithTrimmedReason` → `RejectionReason =   Budget is used up   }`; `...500CharsWithSurroundingSpaces...` → `Actual:   ReasonTooLong` |
| 7 | ใส่ `.Trim()` คืน แล้วรัน | **Pass** 77/77 |
| 8 | **แก้ App**: ใน `RequestRules.cs` `FormatRequestCode` เปลี่ยน `"D4"` เป็น `"D3"` แล้วรัน | **Fail** 3 tests — `FormatRequestCode_Id_PadsToFourDigits(id: 7, expected: "REQ-0007")` → `Assert.Equal() Failure: Strings differ` `Expected: "REQ-0007"` `Actual:   "REQ-007"` (และ id 1, 42) — id 9999 และ 10000 ยังผ่าน |
| 9 | คืน `"D4"` แล้วรัน | **Pass** 77/77 |
| 10 | **แก้ App (Boundary 150)**: ใน `RequestValidation.cs` เปลี่ยน `trimmedTitle.Length > RequestLimits.TitleMaxLength` เป็น `>=` แล้วรัน | **Fail** 2 tests — `ValidateNewRequest_TitleUpTo150Chars_IsValid(length: 150)` และ `..._TitleOf150CharsPaddedWithSpaces_...` → `Assert.Empty() Failure: Collection was not empty` `Collection: [["title"] = "Title must be at most 150 characters"]` |
| 11 | คืน `>` แล้วรัน | **Pass** 77/77 |
| 12 | **แก้ App (Permission)**: ใน `RequestPermissions.cs` `CanViewRequest` ลบ `\|\| request.CreatedById == actor.Id` (เหลือ `actor.Role == Role.Admin;`) แล้วรัน | **Fail** 1 test — `CanViewRequest_UserViewsOwnRequest_ReturnsTrue` → `Assert.True() Failure` `Expected: True` `Actual:   False` |
| 13 | คืนค่าแล้วรัน | **Pass** 77/77 |
| 14 | (เสริม) ใน `RequestRules.cs` `RequestCodePattern` เปลี่ยน `[0-9]` เป็น `\d` แล้วรัน | **Fail** 1 test — `ParseRequestCode_InvalidInput_ReturnsNull(input: "๑๒")` → `System.FormatException : The input string '๑๒' was not in a correct format.` → คืนค่า |

ผลจริงของข้อ 4 (ตัด Stack trace ออก):

```text
  Failed Rms.Domain.Tests.ReviewRulesTests.DecideReview_ReasonOf500CharsWithSurroundingSpaces_IsAcceptedBecauseLengthIsCountedAfterTrim [3 ms]
  Error Message:
   Assert.Null() Failure: Value of type 'Nullable<ReviewError>' has a value
Expected: null
Actual:   ReasonTooLong
  Failed Rms.Domain.Tests.ReviewRulesTests.DecideReview_ReasonLengthWithinLimit_IsAccepted(length: 500) [1 ms]
  Error Message:
   Assert.Null() Failure: Value of type 'Nullable<ReviewError>' has a value
Expected: null
Actual:   ReasonTooLong
Failed!  - Failed:     2, Passed:    75, Skipped:     0, Total:    77, Duration: 77 ms - Rms.Domain.Tests.dll (net10.0)
```

**สิ่งที่ได้เรียนรู้:**

- **Boundary value** จับ off-by-one ได้เพราะมี `InlineData(500)` — ถ้าทดสอบแค่ `1` กับ `2000` จะไม่เห็นบั๊กในข้อ 4 และ 10 เลย
- Test ชื่อดี + `[Theory]` แสดง **ค่าที่ทำให้พัง** ในชื่อ (`length: 500`, `reason: "\t\n"`) → ไม่ต้องเปิด Debugger
- **เลือก Assert ให้ข้อความ Fail มีประโยชน์**: `Assert.Null(result.Error)` บอกว่า `Actual: ReasonTooLong` ส่วน `Assert.True(result.Ok)` (ข้อ 12) บอกแค่ `Expected: True Actual: False` — เทียบกันดู
- Test whitespace-only (`"   "`, `"\t\n"`) ป้องกันคนลบ `.Trim()` (ข้อ 6) — กติกาเดียวกับ Web/Mobile ใน Module 3
- ข้อ 14: ใน .NET `\d` จับ **ตัวเลขทุกภาษา** (รวมเลขไทย) แต่ `int.Parse` แปลงไม่ได้ → ช่อง Search จะ Error 500; Test Equivalence class "ตัวเลขที่ไม่ใช่ ASCII" จับได้ ทั้งที่ Regex เดียวกันใน TypeScript (`\d` ของ JavaScript = `[0-9]`) ไม่มีปัญหานี้ — พอร์ตโค้ดข้ามภาษาต้องมี Test ตาม

## เฉลย / คืนค่า

- Test ต้นฉบับคือเฉลย — ทุกข้อจบด้วย **Pass 77/77**
- ตรวจว่าคืนค่าครบ (เมื่อ Lab นี้อยู่ใน Git แล้ว): `git diff -- training/dotnet` ต้องว่าง (หรือ `git checkout -- training/dotnet/src training/dotnet/tests` เพื่อคืนทั้งหมด)
- แบบฝึกเพิ่ม (ไม่มีเฉลยในโค้ด): เขียน Test `RequestRules.ParseRequestCode` สำหรับ `"REQ-00012"` และ `"Req-12"` — ผลควรเป็น `12` ทั้งคู่ (ทำไม? ดู `0*` และ `RegexOptions.IgnoreCase`)

---
ผลด้านบนใช้ xUnit v3 4.0.4 (`xunit.v3.mtp-off`), .NET SDK 10.0.404 · ถัดไป: [Case 2](2_case_mock_service_moq_nsubstitute.md)
