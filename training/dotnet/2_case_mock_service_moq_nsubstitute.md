# Case 2 — Mock Repository / Notifier ด้วย Moq และ NSubstitute (.NET) · Module 2

| | |
|---|---|
| **ทดสอบอะไร** | `RequestsService` — Approve ใช้เวลาจาก `IClock` ที่ Inject เข้ามา · แจ้ง `IReviewNotifier` **1 ครั้ง** หลัง Review สำเร็จ · Review ซ้ำ → `ConflictException` และ**ไม่**บันทึก/ไม่แจ้ง · คำร้องคนอื่น → `NotFoundException` · Reason ว่าง → `ValidationFailedException` |
| **ไฟล์ Test** | `training/dotnet/tests/Rms.Application.Tests/Requests/` — `RequestsServiceMoqTests.cs` (Moq) · `RequestsServiceNSubstituteTests.cs` (NSubstitute, Scenario เดียวกัน) · `RequestsServiceFakeTests.cs` (ไม่ใช้ Library) · `Notifications/WebhookReviewNotifierTests.cs` (Mock HTTP) |
| **โค้ดที่ถูกทดสอบ** | `training/dotnet/src/Rms.Application/Requests/RequestsService.cs` (พอร์ตจาก `apps/api/src/requests/requests.service.ts`) |
| **รัน** | `cd training/dotnet && dotnet test tests/Rms.Application.Tests --filter "FullyQualifiedName~Rms.Application.Tests.Requests"` |

> บรรทัดที่ให้แก้มีคอมเมนต์ `// ลองทำ (Case 2)` กำกับไว้แล้ว

## Dependency ของ Service

```text
RequestsService ──▶ IRequestsRepository   (ข้อมูล — Test แทนด้วย Mock หรือ InMemoryRequestsRepository)
       │──────────▶ IClock                (เวลา — Test แทนด้วยเวลาคงที่ 2026-12-02T10:00:00Z)
       └──────────▶ IReviewNotifier ──▶ IHttpClient   (Webhook — Test แทนด้วย Mock, ไม่ยิง Network)
```

ทุกตัวเข้ามาทาง **Constructor** (`public sealed class RequestsService(IRequestsRepository repository, IClock clock, IReviewNotifier notifier)`) — Test จึงส่งตัวปลอมเข้าไปได้โดยไม่ต้องใช้ DI container

## Mock vs Stub vs Fake (vs Spy) — ดูจากโค้ดจริงใน Lab

| ชนิด | คืออะไร | ใน Lab นี้ | Test ถามมันว่า "ถูกเรียกไหม?" |
|---|---|---|---|
| **Stub** | คืนค่าที่กำหนดไว้ ไม่มี Logic | `FixedClock` (`TestDoubles/HandWrittenDoubles.cs`) · `_clock.Setup(c => c.Now()).Returns(Now)` | ไม่ถาม |
| **Mock** | ตั้งความคาดหวัง แล้ว **Verify** ว่าถูกเรียกถูกต้อง | `_notifier.Verify(..., Times.Once)` (Moq) · `_notifier.Received(1)...` (NSubstitute) | ถาม — นี่คือจุดประสงค์ |
| **Fake** | Implementation ที่ทำงานได้จริงแต่ "ง่ายกว่า" ของจริง | `InMemoryRequestsRepository` (Dictionary แทน PostgreSQL) | ไม่ถาม — ตรวจผลลัพธ์แทน |
| **Spy** | ตัวจริง/ตัวเขียนเองที่ **บันทึก** การเรียกไว้ให้ตรวจทีหลัง | `RecordingReviewNotifier.Sent` | ถาม — ผ่านรายการที่บันทึกไว้ |

หมายเหตุ: Moq/NSubstitute สร้าง Object ตัวเดียวที่เป็นได้ทั้ง Stub และ Mock — "ชนิด" ขึ้นกับ **วิธีที่ Test ใช้** มัน ไม่ใช่ Library

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รันคำสั่งด้านบน | **Pass** — `Passed!  - Failed:     0, Passed:    20, Skipped:     0, Total:    20` |
| 2 | เปิด `RequestsServiceMoqTests.cs` กับ `RequestsServiceNSubstituteTests.cs` คู่กัน | Test ชื่อเดียวกัน, AAA เหมือนกัน — ต่างกันแค่ Syntax (`Setup/Returns/Verify/.Object` vs `Returns/Received`) |
| 3 | **แก้ App (ลืมแจ้งเตือน)**: ใน `RequestsService.cs` เพิ่มบรรทัด `if (decision == ReviewDecision.Reject)` ไว้เหนือ `await notifier.RequestReviewedAsync(...` (แจ้งเฉพาะตอน Reject) แล้วรัน | **Fail** 3 tests (ดูผลจริงด้านล่าง) — Moq: `Expected invocation on the mock once, but was 0 times` · NSubstitute: `Expected to receive exactly 1 call matching: ... Actually received no matching calls.` · Fake/Spy: `Assert.Single() Failure: The collection was empty` |
| 4 | ลบบรรทัด `if` ออก แล้วรัน | **Pass** 20/20 |
| 5 | **แก้ App (Security)**: ใน `FindVisibleRequestAsync` ลบ `\|\| !RequestPermissions.CanViewRequest(actor, request)` (เหลือ `if (request is null)`) แล้วรัน | **Fail** 2 tests — `GetByIdAsync_AnotherUsersRequest_ThrowsNotFoundNotForbidden` ทั้ง Moq และ NSubstitute → `Assert.Throws() Failure: No exception was thrown` `Expected: typeof(Rms.Application.Requests.NotFoundException)` |
| 6 | คืนค่าข้อ 5 แล้วรัน | **Pass** 20/20 |
| 7 | **แก้ Test (Strict vs Loose)**: ใน Test `ApproveAsync_PendingRequest_SavesApprovedChangesUsingInjectedClock` **ทั้ง 2 ไฟล์** แก้ `new ReviewChanges(RequestStatus.Approved, Admin.Id, Now, null)` เป็น `... Now.AddHours(7), null)` แล้วรัน | **Fail** 2 tests แต่ **ข้อความต่างกัน**: Moq (`MockBehavior.Strict`) → `Moq.MockException : IRequestsRepository.ApplyReviewAsync(7, ReviewChanges { ... ReviewedAt = 12/02/2026 10:00:00 +00:00 ... }) invocation failed with mock behavior Strict.` · NSubstitute (Loose) → คืน `null` ให้เงียบ ๆ → Service คิดว่ามีคนอื่น Review ก่อน → `Rms.Application.Requests.ConflictException : This request has already been reviewed` |
| 8 | คืนค่าข้อ 7 แล้วรัน | **Pass** 20/20 |
| 9 | (เสริม) ใน `ReviewAsync` เปลี่ยน `clock.Now()` เป็น `DateTimeOffset.UtcNow` แล้วรัน | **Build fail** ก่อนถึง Test — `error CS9113: Parameter 'clock' is unread.` (เพราะ `TreatWarningsAsErrors`) → คืนค่า |
| 10 | (เสริม) รัน `dotnet test tests/Rms.Application.Tests --filter "FullyQualifiedName~WebhookReviewNotifierTests"` | **Pass** 5 — Mock `IHttpClient` ให้ `ThrowsAsync(new HttpRequestException(...))` แล้ว Notifier ต้อง**ไม่** Throw (Webhook พังต้องไม่ทำให้ Review พัง) |

ผลจริงของข้อ 3 (ตัด Stack trace ออก):

```text
  Failed Rms.Application.Tests.Requests.RequestsServiceFakeTests.ApproveAsync_SecondReviewOfSameRequest_ThrowsConflictAndNotifiesOnlyOnce [47 ms]
  Error Message:
   Assert.Single() Failure: The collection was empty
  Failed Rms.Application.Tests.Requests.RequestsServiceNSubstituteTests.ApproveAsync_PendingRequest_NotifiesOnceWithReviewedEvent [18 ms]
  Error Message:
   NSubstitute.Exceptions.ReceivedCallsException : Expected to receive exactly 1 call matching:
	RequestReviewedAsync(e => ((((e.Code == "REQ-0007") AndAlso (Convert(e.Status, Int32) == 1)) AndAlso (e.ReviewedById == TestData.Admin.Id)) AndAlso (e.ReviewedAt == TestData.Now)))
Actually received no matching calls.

  Failed Rms.Application.Tests.Requests.RequestsServiceMoqTests.ApproveAsync_PendingRequest_NotifiesOnceWithReviewedEvent [26 ms]
  Error Message:
   Moq.MockException : 
Expected invocation on the mock once, but was 0 times: n => n.RequestReviewedAsync(It.Is<RequestReviewedEvent>(e => ((e.Code == "REQ-0007" && (int)e.Status == 1) && e.ReviewedById == TestData.Admin.Id) && e.ReviewedAt == TestData.Now))

Performed invocations:

   Mock<IReviewNotifier:4> (n):
   No invocations performed.

Failed!  - Failed:     3, Passed:    17, Skipped:     0, Total:    20, Duration: 197 ms - Rms.Application.Tests.dll (net10.0)
```

ผลจริงของข้อ 7:

```text
  Failed Rms.Application.Tests.Requests.RequestsServiceNSubstituteTests.ApproveAsync_PendingRequest_SavesApprovedChangesUsingInjectedClock [5 ms]
  Error Message:
   Rms.Application.Requests.ConflictException : This request has already been reviewed
  Failed Rms.Application.Tests.Requests.RequestsServiceMoqTests.ApproveAsync_PendingRequest_SavesApprovedChangesUsingInjectedClock [8 ms]
  Error Message:
   Moq.MockException : IRequestsRepository.ApplyReviewAsync(7, ReviewChanges { Status = Approved, ReviewedById = 1, ReviewedAt = 12/02/2026 10:00:00 +00:00, RejectionReason =  }) invocation failed with mock behavior Strict.
All invocations on the mock must have a corresponding setup.

Failed!  - Failed:     2, Passed:    18, Skipped:     0, Total:    20, Duration: 246 ms - Rms.Application.Tests.dll (net10.0)
```

**สิ่งที่ได้เรียนรู้:**

- **Verify** คือสิ่งที่ทำให้ Mock ต่างจาก Stub — ข้อ 3 Service คืนค่าถูกทุกอย่าง มีแค่ "ไม่ได้แจ้งเตือน" ซึ่งดูจากค่าที่คืนไม่ได้ ต้องถาม Mock
- Fake (`InMemoryRequestsRepository`) + Spy ตรวจ **ผลลัพธ์ปลายทาง** — Test อ่านเป็น Scenario และไม่พังเมื่อเปลี่ยนวิธีเรียก Repository ภายใน; Mock ตรวจ **การเรียก** — แม่นกว่าแต่ผูกกับ Implementation มากกว่า
- ข้อ 5 คือ Security regression (เหมือน Module 7 Case 4): ลบ Permission check แล้ว Unit test ที่ Mock Repository จับได้ภายในวินาที โดยไม่ต้องมี Database
- Strict mock (Moq) บอกตรง ๆ ว่า "ถูกเรียกด้วยค่าที่ไม่ได้ Setup" ส่วน Loose (NSubstitute, Moq ค่าเริ่มต้น) คืนค่า Default (`null`) แล้ว Test ไป Fail ที่อื่น → อ่านสาเหตุยากกว่า (ข้อ 7) แต่ Strict ทำให้ Test เปราะ — เลือกตามความเหมาะสม
- ข้อ 9: การ Inject `IClock` แล้วเผลอใช้ `DateTimeOffset.UtcNow` ตรง ๆ — Compiler + `TreatWarningsAsErrors` ช่วยจับให้ก่อน (ใน TypeScript ไม่มี Warning นี้ ต้องพึ่ง Test)

## เฉลย / คืนค่า

- Test ต้นฉบับคือเฉลย — ทุกข้อจบด้วย **Pass 20/20** (ทั้ง Project: `Passed: 30, Skipped: 1`)
- ตรวจว่าคืนค่าครบ (เมื่อ Lab นี้อยู่ใน Git แล้ว): `git diff -- training/dotnet` ต้องว่าง
- แบบฝึกเพิ่ม: เขียน Test `RejectAsync_ReasonLongerThan500_ThrowsValidationWithTooLongMessage` ทั้งแบบ Moq และ NSubstitute — ข้อความที่ต้องได้คือ `"Rejection reason must be at most 500 characters"` (`RequestMessages.RejectionReasonTooLong`)

---
ผลด้านบนใช้ Moq 4.21.0, NSubstitute 6.2.0, xUnit v3 4.0.4, .NET SDK 10.0.404 · ก่อนหน้า: [Case 1](1_case_unit_test_domain_rules.md) · ถัดไป: [Case 3](3_case_refactor_for_testability.md)
