# Case 3 — Refactor for Testability: Before → After + FakeTimeProvider (.NET) · Module 2

| | |
|---|---|
| **ทดสอบอะไร** | Job ส่ง Reminder webhook ให้คำร้องที่ค้าง **Pending ≥ 3 วัน** · Pending 3 วันขาด 1 วินาที → ไม่ส่ง · ครบ 3 วันพอดี → ส่ง 1 ครั้งด้วย Payload ที่รู้ค่าแน่นอน · คำร้องที่ Review แล้ว → ข้าม · ไม่ตั้ง URL → ไม่เรียก HTTP · Webhook ตอบ 503 → ไม่นับว่าส่งสำเร็จ |
| **ไฟล์ Test** | `training/dotnet/tests/Rms.Application.Tests/Refactoring/PendingReminderJobTests.cs` (After) · `PendingReminderJobBeforeTests.cs` (Before — Skip ไว้) |
| **โค้ดที่ถูกทดสอบ** | `training/dotnet/src/Rms.Application/Refactoring/Before/PendingReminderJobBefore.cs` → `After/PendingReminderJob.cs` |
| **รัน** | `cd training/dotnet && dotnet test tests/Rms.Application.Tests --filter "FullyQualifiedName~Rms.Application.Tests.Refactoring"` |

> บรรทัดที่ให้แก้มีคอมเมนต์ `// ลองทำ (Case 3)` กำกับไว้แล้ว

## Before → After (เปิด 2 ไฟล์เทียบกัน)

| ใน Before เรียกตรง ๆ | ปัญหาตอน Test | After รับเข้ามาทาง Constructor | ใน Test ใช้ |
|---|---|---|---|
| `DateTime.Now` | ผลเปลี่ยนตามวันที่รัน · ปน Local time กับ UTC | `TimeProvider` (มีใน .NET 8+) → `time.GetUtcNow()` | `FakeTimeProvider` + `.Advance(TimeSpan.FromDays(3))` |
| `Random.Shared.Next(...)` | Reminder id ไม่เหมือนเดิมทุกครั้ง → Assert ไม่ได้ | `IReminderIdGenerator` | `SequentialReminderIds` (Stub: `RMD-000001`, `RMD-000002`, …) |
| `Environment.GetEnvironmentVariable("REVIEW_WEBHOOK_URL")` | ขึ้นกับเครื่องที่รัน | `ReminderOptions` (อ่าน Env ครั้งเดียวที่ Composition root ด้วย `ReminderOptions.FromEnvironment()`) | `new ReminderOptions("https://hooks.example.test/rms")` |
| `new HttpClient()` + `PostAsJsonAsync` | ยิง Network จริง: ช้า, Flaky, ต้องมี Server | `IHttpClient` | `Mock<IHttpClient>` (Moq) |

Production wiring (ไม่ได้อยู่ใน Lab เพราะไม่มี Program.cs):

```csharp
var job = new PendingReminderJob(TimeProvider.System, new RandomReminderIdGenerator(),
    new HttpClientAdapter(httpClient), ReminderOptions.FromEnvironment());
```

`IClock` (ที่ `RequestsService` ใช้ — แบบเดียวกับ `apps/api`) กับ `TimeProvider` (ที่ After ใช้) แก้ปัญหาเดียวกัน: `IClock` เขียนเองได้ทุก Version, `TimeProvider` เป็นมาตรฐานของ .NET 8+ และมี `FakeTimeProvider` สำเร็จรูป (รองรับ Timer/`Task.Delay` ด้วย) — Project ใหม่แนะนำ `TimeProvider`

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รันคำสั่งด้านบน | **Pass** — `Passed!  - Failed:     0, Passed:     5, Skipped:     1, Total:     6` (ตัวที่ Skip คือ Before) |
| 2 | **แก้ App (Boundary)**: ใน `After/PendingReminderJob.cs` เปลี่ยน `if (pendingFor < threshold)` เป็น `<=` แล้วรัน | **Fail** 1 test — `SendRemindersAsync_PendingForExactly3Days_SendsReminderWithKnownId` → `Assert.Equal() Failure: Values differ` `Expected: 1` `Actual:   0` |
| 3 | คืน `<` แล้วรัน | **Pass** 5 (+1 Skip) |
| 4 | **แก้ Test (ใช้นาฬิกาจริง)**: ใน `PendingReminderJobTests.cs` method `CreateJob` เปลี่ยน `new(_time, new SequentialReminderIds()` เป็น `new(TimeProvider.System, new SequentialReminderIds()` แล้วรัน | **Fail** 2 tests — `..._PendingForOneSecondLessThan3Days_SendsNothing` → `Expected: 0` `Actual:   1` · `..._PendingForExactly3Days_...` → Moq แสดง Payload ที่ส่งจริงเป็น `PendingDays = 8` แทน `3` (**ตัวเลขนี้เปลี่ยนตามวันที่รัน** — ผลนี้รันวันที่ 2026-12-10) |
| 5 | คืนค่าข้อ 4 แล้วรัน | **Pass** 5 (+1 Skip) |
| 6 | **ลองเขียน Test ให้ Before**: ใน `PendingReminderJobBeforeTests.cs` เปลี่ยน `[Fact(Skip = "...")]` (2 บรรทัด) เป็น `[Fact]` แล้วรัน `dotnet test tests/Rms.Application.Tests --filter "FullyQualifiedName~PendingReminderJobBeforeTests"` | **Fail** — `Assert.Equal() Failure: Values differ` `Expected: 1` `Actual:   0` (เครื่องนี้ไม่มี `REVIEW_WEBHOOK_URL` → Job คืน 0 ทันที) |
| 7 | ตั้ง Env ชี้ไป Port ที่ไม่มี Server แล้วรันข้อ 6 ซ้ำ — Bash: `REVIEW_WEBHOOK_URL=http://127.0.0.1:9/hook dotnet test tests/Rms.Application.Tests --filter "FullyQualifiedName~PendingReminderJobBeforeTests"` · PowerShell: `$env:REVIEW_WEBHOOK_URL='http://127.0.0.1:9/hook'; dotnet test tests/Rms.Application.Tests --filter "FullyQualifiedName~PendingReminderJobBeforeTests"; Remove-Item Env:REVIEW_WEBHOOK_URL` | **Fail** ด้วยเหตุผลใหม่ และใช้เวลา ~2 วินาที — `System.Net.Http.HttpRequestException : No connection could be made because the target machine actively refused it. (127.0.0.1:9)` |
| 8 | ใส่ `Skip` คืน แล้วรันข้อ 1 | **Pass** 5 (+1 Skip) |

ผลจริงของข้อ 4:

```text
  Failed Rms.Application.Tests.Refactoring.PendingReminderJobTests.SendRemindersAsync_PendingForOneSecondLessThan3Days_SendsNothing [10 ms]
  Error Message:
   Assert.Equal() Failure: Values differ
Expected: 0
Actual:   1
  Failed Rms.Application.Tests.Refactoring.PendingReminderJobTests.SendRemindersAsync_PendingForExactly3Days_SendsReminderWithKnownId [24 ms]
  Error Message:
   Moq.MockException : 
Expected invocation on the mock once, but was 0 times: h => h.PostJsonAsync("https://hooks.example.test/rms", ReminderPayload { Type = request.reminder, ReminderId = RMD-000001, Code = REQ-0007, PendingDays = 3 }, It.IsAny<CancellationToken>())

Performed invocations:

   Mock<IHttpClient:4> (h):

      IHttpClient.PostJsonAsync("https://hooks.example.test/rms", ReminderPayload { Type = request.reminder, ReminderId = RMD-000001, Code = REQ-0007, PendingDays = 8 }, CancellationToken)


Failed!  - Failed:     2, Passed:     3, Skipped:     1, Total:     6, Duration: 354 ms - Rms.Application.Tests.dll (net10.0)
```

**สิ่งที่ได้เรียนรู้:**

- โค้ดที่ "สร้าง/อ่าน Dependency เอง" (`DateTime.Now`, `Random`, `Environment`, `new HttpClient()`) **ทำงานได้** แต่ Test ได้แค่แบบ Integration ที่ขึ้นกับวัน, เครื่อง และ Network (ข้อ 6–7) — 1 Test ให้ผล Fail ได้ 2 แบบจาก Env ต่างกัน
- Refactor = ย้ายการสร้าง Dependency ออกไปที่ขอบระบบ (Composition root) แล้วรับเข้ามาทาง Constructor — **Behaviour ไม่เปลี่ยน** แต่ Test ได้ทุกกรณีใน 0.x วินาที
- `FakeTimeProvider.Advance()` ทำให้ Test Boundary ที่ "3 วันพอดี" และ "ขาด 1 วินาที" ได้แม่นยำ (ข้อ 2) — กับ `DateTime.Now` ทำไม่ได้
- ใช้ `record` (`ReminderPayload`) แทน Anonymous type เป็น Body → Mock เทียบค่าได้ และข้อความ Fail แสดงค่าจริงที่ถูกส่ง (ข้อ 4)

## เฉลย / คืนค่า

- Test ต้นฉบับคือเฉลย — ทุกข้อจบด้วย **Pass 5, Skip 1**
- ตรวจว่าคืนค่าครบ (เมื่อ Lab นี้อยู่ใน Git แล้ว): `git diff -- training/dotnet` ต้องว่าง และไม่มี `REVIEW_WEBHOOK_URL` ค้างใน Terminal (`echo $REVIEW_WEBHOOK_URL` / `$env:REVIEW_WEBHOOK_URL` ต้องว่าง)
- แบบฝึกเพิ่ม: เพิ่ม Test ว่าคำร้อง 2 รายการที่ค้างครบ 3 วัน ได้ Reminder id `RMD-000001` และ `RMD-000002` ตามลำดับ (ใช้ `Times.Once` กับแต่ละ Payload)

---
ผลด้านบนใช้ Microsoft.Extensions.TimeProvider.Testing 11.1.0, Moq 4.21.0, .NET SDK 10.0.404 · ก่อนหน้า: [Case 2](2_case_mock_service_moq_nsubstitute.md) · ถัดไป: [Case 4](4_case_coverage_sonarqube.md)
