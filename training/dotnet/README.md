# .NET Track — Module 1 (Unit Testing) และ Module 2 (DI, Mocking & Coverage)

Lab สำหรับผู้เรียนสาย .NET — Application หลักใน `apps/` เป็น NestJS / Next.js / Flutter จึงพอร์ต **Business rules ชุดเดียวกัน** ของ Request Management System (RMS) มาเป็น C# ให้ใช้ฝึก Concept เดียวกันกับ Track อื่น

| | |
|---|---|
| **Stack** | .NET 10 (`net10.0`, C# 14) · xUnit v3 · Moq · NSubstitute · `FakeTimeProvider` · coverlet |
| **ต้องมี** | .NET SDK **10.0.100 ขึ้นไป** (ตรวจ: `dotnet --list-sdks`) — SDK 8 อย่างเดียว Build ไม่ได้ เพราะ Target เป็น `net10.0` |
| **ไม่ต้องมี** | Database, Docker, Node — ทุกอย่างอยู่ใน Memory |
| **ทดสอบแล้วกับ** | .NET SDK 10.0.404 บน Windows 11 |

## เริ่มต้น

```bash
cd training/dotnet
dotnet restore          # ครั้งแรกต้องต่อ Internet (หรือใช้ Offline feed — ดูหัวข้อ NuGet packages)
dotnet build            # Build succeeded. 0 Warning(s) 0 Error(s)
dotnet test             # Passed: 77 (Rms.Domain.Tests) · Passed: 30, Skipped: 1 (Rms.Application.Tests)
```

> Test ที่ถูก Skip 1 ตัวคือ `PendingReminderJobBeforeTests` — ตั้งใจ Skip เพื่อให้เห็นว่าโค้ด "Before" เขียน Unit test ไม่ได้ (ดู [Case 3](3_case_refactor_for_testability.md))

## โครงสร้าง

```text
training/dotnet/
├── Rms.sln · global.json · Directory.Build.props · Directory.Packages.props · coverlet.runsettings · dotnet-tools.json
├── src/
│   ├── Rms.Domain/                 ← Module 1: pure functions ไม่มี I/O
│   │   ├── Review.cs               ← ReviewRules.DecideReview()        (review.ts)
│   │   ├── RequestRules.cs         ← CanTransition / IsFinalStatus / FormatRequestCode / ParseRequestCode (request.rules.ts)
│   │   ├── RequestPermissions.cs   ← CanCreate / CanView / CanReview / RequestScopeFor (request.permissions.ts)
│   │   ├── RequestValidation.cs    ← Title ≤150, Description ≤2000      (create-request.dto.ts)
│   │   └── RequestLimits.cs        ← REQUEST_LIMITS + REQUEST_MESSAGES
│   └── Rms.Application/            ← Module 2: Service + dependency ที่ Inject ได้
│       ├── Requests/RequestsService.cs          (requests.service.ts — ตัดให้สั้นลง)
│       ├── Requests/IRequestsRepository.cs + InMemoryRequestsRepository.cs   (ไม่มี Database)
│       ├── Abstractions/IClock.cs · IHttpClient.cs                           (clock.ts · http-client.ts)
│       ├── Notifications/IReviewNotifier.cs · WebhookReviewNotifier.cs       (review-notifier.ts)
│       └── Refactoring/Before/ · Refactoring/After/                          ← แบบฝึก Refactor for testability
└── tests/
    ├── Rms.Domain.Tests/           ← xUnit: AAA, Happy/Edge/Error, [Theory] boundary values
    └── Rms.Application.Tests/      ← Moq, NSubstitute, Fake/Stub/Spy, FakeTimeProvider
```

ชื่อ Class/Method เทียบกับ TypeScript ตรงตัว (`decideReview` → `ReviewRules.DecideReview`, `'NOT_PENDING'` → `ReviewError.NotPending`) ส่วนต่างที่ตั้งใจ: Validation ของ Title/Description ใน API อยู่บน DTO (class-validator) — ฝั่ง .NET แยกเป็นฟังก์ชัน `RequestValidation.ValidateNewRequest()` เพื่อให้ Unit test ได้ตรง ๆ

## กติกาทางธุรกิจ (เหมือน [Module 1](../module-01/README.md))

- Title: บังคับ, ไม่รับ whitespace อย่างเดียว, ยาวไม่เกิน **150** ตัวอักษร (นับหลัง Trim)
- Description: บังคับ, ไม่รับ whitespace อย่างเดียว, ยาวไม่เกิน **2000** ตัวอักษร
- Rejection reason: บังคับเมื่อ Reject, ยาวไม่เกิน **500** ตัวอักษร (นับหลัง Trim)
- Status: `Pending → Approved` หรือ `Pending → Rejected` เท่านั้น; Approved / Rejected เป็นสถานะสุดท้าย
- USER สร้างคำร้องได้ และเห็นเฉพาะของตัวเอง; ADMIN เห็นทั้งหมด และ Approve/Reject ได้เฉพาะ Pending
- คำร้องของคนอื่นตอบ **404 (NotFound)** ไม่ใช่ 403 — ไม่บอกว่า id นั้นมีอยู่จริง

## Map กับหัวข้อ Module 1 / 2

| หัวข้อในหลักสูตร | ดูที่ไฟล์ | Case |
|---|---|---|
| 1 · โครงสร้าง Test: **AAA** (Arrange / Act / Assert) | `tests/Rms.Domain.Tests/ReviewRulesTests.cs` | [1](1_case_unit_test_domain_rules.md) |
| 1 · ตั้งชื่อ Test: `Method_Scenario_ExpectedResult` | ทุกไฟล์ใน `tests/` | 1 |
| 1 · Happy / Edge / Error cases | `ReviewRulesTests.cs` (แบ่ง Section ไว้) | 1 |
| 1 · **Boundary value** (`[Theory]` + `[InlineData]` ที่ 149/150/151, 499/500/501, 2000/2001) | `RequestValidationTests.cs`, `ReviewRulesTests.cs` | 1 |
| 1 · Equivalence partitioning / Decision table | `RequestRulesTests.cs` (`ParseRequestCode`, `CanTransition` ครบ 9 คู่) | 1 |
| 1 · Permission ตาม Role / Ownership | `RequestPermissionsTests.cs` | 1 |
| 1 · เลือก Framework: xUnit vs NUnit vs MSTest | [ตารางด้านล่าง](#เลือก-framework-xunit-vs-nunit-vs-mstest) | — |
| 2 · Dependency Injection ผ่าน Constructor | `RequestsService(IRequestsRepository, IClock, IReviewNotifier)` | [2](2_case_mock_service_moq_nsubstitute.md) |
| 2 · Mock Repository + Verify ว่าเรียก Notifier | `RequestsServiceMoqTests.cs`, `RequestsServiceNSubstituteTests.cs` | 2 |
| 2 · **Mock vs Stub vs Fake (vs Spy)** | `RequestsServiceFakeTests.cs`, `TestDoubles/HandWrittenDoubles.cs` | 2 |
| 2 · Mock HTTP Client (ไม่ยิง Network จริง) | `Notifications/WebhookReviewNotifierTests.cs` | 2 |
| 2 · **Refactor for testability** (`DateTime.Now`, `Random`, `Environment`, `HttpClient`) | `src/Rms.Application/Refactoring/Before` → `After` | [3](3_case_refactor_for_testability.md) |
| 2 · Fake clock: `IClock` (แบบเดียวกับ API) และ `TimeProvider` / `FakeTimeProvider` (.NET 8+) | `RequestsService` ใช้ `IClock` · `PendingReminderJob` ใช้ `TimeProvider` | 2, 3 |
| 2 · **Code coverage** (coverlet → Cobertura / OpenCover) + SonarQube | `coverlet.runsettings` | [4](4_case_coverage_sonarqube.md) |

## Hands-on Cases

| Case | หัวข้อ | ไฟล์ |
|---|---|---|
| 1 | Unit test Business rules ด้วย xUnit (AAA, `[Theory]`, Boundary) | [1_case_unit_test_domain_rules.md](1_case_unit_test_domain_rules.md) |
| 2 | Mock Repository / Notifier ด้วย Moq และ NSubstitute · Mock vs Stub vs Fake | [2_case_mock_service_moq_nsubstitute.md](2_case_mock_service_moq_nsubstitute.md) |
| 3 | Refactor for testability: Before → After + `FakeTimeProvider` | [3_case_refactor_for_testability.md](3_case_refactor_for_testability.md) |
| 4 | Coverage ด้วย coverlet + ส่งให้ SonarQube | [4_case_coverage_sonarqube.md](4_case_coverage_sonarqube.md) |

## คำสั่งที่ใช้บ่อย

```bash
dotnet test tests/Rms.Domain.Tests                                         # เฉพาะ Module 1
dotnet test tests/Rms.Application.Tests                                    # เฉพาะ Module 2
dotnet test --filter "FullyQualifiedName~ReviewRulesTests"                 # เฉพาะ Class
dotnet test --filter "DisplayName~ReasonLengthWithinLimit"                 # เฉพาะ Test (รวมทุก InlineData)
dotnet test --logger "console;verbosity=detailed"                          # แสดงชื่อ Test ทุกตัว
dotnet test --collect:"XPlat Code Coverage" --settings coverlet.runsettings --results-directory TestResults   # Coverage (Case 4)
```

> รัน `--filter` ที่ระดับ Solution จะเห็นข้อความ `No test matches the given testcase filter ...` ของ Test project ที่ไม่มี Test ตรง Filter — เป็นข้อมูล ไม่ใช่ Error

## NuGet packages

ทุก Version อยู่ที่เดียวใน `Directory.Packages.props` (Central Package Management) — ตรวจกับ nuget.org เมื่อ 2026-12-10

| Package ID | Version | ใช้ทำอะไร | Project |
|---|---|---|---|
| `Microsoft.Extensions.Logging.Abstractions` | 10.0.16 | `ILogger<T>` ใน `WebhookReviewNotifier` | Rms.Application |
| `Microsoft.NET.Test.Sdk` | 18.13.0 | Test host (VSTest) | ทั้ง 2 Test project |
| `xunit.v3.mtp-off` | 4.0.4 | xUnit v3 (ปิด Microsoft Testing Platform — ดูหมายเหตุ) | ทั้ง 2 Test project |
| `xunit.runner.visualstudio` | 4.0.2 | ให้ `dotnet test` / Test Explorer หา xUnit test เจอ | ทั้ง 2 Test project |
| `coverlet.collector` | 10.1.1 | Data collector `XPlat Code Coverage` | ทั้ง 2 Test project |
| `Moq` | 4.21.0 | Mocking library ตัวที่ 1 | Rms.Application.Tests |
| `NSubstitute` | 6.2.0 | Mocking library ตัวที่ 2 | Rms.Application.Tests |
| `Microsoft.Extensions.TimeProvider.Testing` | 11.1.0 | `FakeTimeProvider` | Rms.Application.Tests |

Transitive packages ที่ถูกดึงมาด้วย (ต้องมีใน Offline feed เช่นกัน): `castle.core`, `microsoft.bcl.asyncinterfaces`, `microsoft.codecoverage`, `microsoft.extensions.dependencyinjection.abstractions`, `microsoft.testplatform.objectmodel`, `microsoft.testplatform.testhost`, `microsoft.win32.registry`, `system.diagnostics.eventlog`, `system.security.accesscontrol`, `xunit.analyzers`, `xunit.v3.assert`, `xunit.v3.common`, `xunit.v3.core.mtp-off`, `xunit.v3.extensibility.core`, `xunit.v3.runner.common`, `xunit.v3.runner.inproc.console` (รวม 24 packages ≈ 127 MB)

.NET local tools (`dotnet-tools.json`, ใช้เฉพาะ Case 4 — ไม่บังคับ):

| Tool package ID | Version | คำสั่ง |
|---|---|---|
| `dotnet-reportgenerator-globaltool` | 5.6.3 | `dotnet reportgenerator` (HTML coverage report) |
| `dotnet-sonarscanner` | 12.1.0 | `dotnet sonarscanner begin/end` (SonarScanner for .NET) |

### ห้องเรียนที่ไม่มี Wi-Fi — เตรียม Offline feed ล่วงหน้า

ทำบนเครื่องที่ต่อ Internet ได้ (ทดสอบแล้ว: restore จาก Folder นี้อย่างเดียวผ่าน)

```bash
cd training/dotnet
dotnet restore --packages .nuget-offline              # ได้ Folder ที่มีครบ 24 packages (รวม transitive)
dotnet restore --force                                # สำคัญ: restore กลับไปใช้ Global packages folder ตามปกติ
# (ถ้าจะใช้ Case 4) คัดลอก Tool packages เพิ่ม:
#   ~/.nuget/packages/dotnet-reportgenerator-globaltool/5.6.3/  และ  ~/.nuget/packages/dotnet-sonarscanner/12.1.0/
#   ไปไว้ใน .nuget-offline/ ด้วยโครงสร้างเดียวกัน
```

แจก Folder `.nuget-offline` (USB / Shared drive) แล้วบนเครื่องผู้เรียน:

```bash
cd training/dotnet
dotnet restore --source <path>/.nuget-offline
dotnet tool restore --add-source <path>/.nuget-offline   # เฉพาะถ้าใช้ Case 4
dotnet test --no-restore
```

> `.nuget-offline` ไม่ควร Commit เข้า Git (ใหญ่ ~127 MB) — เก็บแยกไว้

### หมายเหตุเรื่อง Version

- **xUnit v3 กับ .NET 10 SDK:** แพ็กเกจ `xunit.v3` 4.x เปิด Microsoft Testing Platform (MTP) เป็นค่าเริ่มต้น และบน .NET 10 SDK `dotnet test` แบบ VSTest จะหยุดด้วย `error : Testing with VSTest target is no longer supported by Microsoft.Testing.Platform on .NET 10 SDK and later` (เจอจริงตอนทำ Lab นี้) จึงใช้ `xunit.v3.mtp-off` ซึ่ง xUnit เตรียมไว้สำหรับกรณีนี้ (ตามเอกสาร xunit.net) — ผลคือ `dotnet test --collect:"XPlat Code Coverage"` ใช้ได้ตามปกติ
- **`TreatWarningsAsErrors=true`** (ใน `Directory.Build.props`) — Warning ทุกตัวทำให้ Build fail เช่น xUnit analyzer `xUnit1051` หรือ `CS9113: Parameter 'clock' is unread` (ดู Case 2)

## เลือก Framework: xUnit vs NUnit vs MSTest

ทั้ง 3 ตัวทำได้ครบเท่ากันสำหรับงานทั่วไป — **ต่างกันที่ Style** มากกว่าความสามารถ ตัวอย่างด้านล่างเป็น Test เดียวกันใน Lab นี้ (โค้ด NUnit / MSTest ผ่านการ Compile และรันผ่านแล้วกับ NUnit 5.0.0 + NUnit3TestAdapter 6.4.0 และ MSTest 4.5.3 ใน Project ทดลองแยก — ไม่ได้อยู่ใน Solution นี้)

| | xUnit (ที่ใช้ใน Lab) | NUnit | MSTest |
|---|---|---|---|
| Test ธรรมดา | `[Fact]` | `[Test]` | `[TestMethod]` (Class ต้องมี `[TestClass]`) |
| Parameterized (Boundary) | `[Theory]` + `[InlineData(500)]` | `[TestCase(500)]` | `[TestMethod]` + `[DataRow(500)]` |
| Setup ก่อนทุก Test | **Constructor** (สร้าง Instance ใหม่ทุก Test) | `[SetUp]` method | `[TestInitialize]` method |
| Assert ค่าเท่ากัน | `Assert.Equal(expected, actual)` | `Assert.That(actual, Is.EqualTo(expected))` | `Assert.AreEqual(expected, actual)` |
| Assert null | `Assert.Null(x)` | `Assert.That(x, Is.Null)` | `Assert.IsNull(x)` |
| Async exception | `await Assert.ThrowsAsync<T>(...)` | `Assert.ThrowsAsync<T>(...)` (ไม่ต้อง await) | `await Assert.ThrowsExactlyAsync<T>(...)` |
| Skip | `[Fact(Skip = "why")]` | `[Ignore("why")]` | `[Ignore("why")]` |

**ตัวอย่าง 1 — Happy path**

```csharp
// xUnit
[Fact]
public void DecideReview_ApprovePendingRequest_ReturnsApprovedChanges()
{
    var result = ReviewRules.DecideReview(RequestStatus.Pending, new ReviewCommand(ReviewDecision.Approve, 1, Now));
    Assert.Equal(new ReviewChanges(RequestStatus.Approved, 1, Now, null), result.Changes);
}

// NUnit
[Test]
public void DecideReview_ApprovePendingRequest_ReturnsApprovedChanges()
{
    var result = ReviewRules.DecideReview(RequestStatus.Pending, new ReviewCommand(ReviewDecision.Approve, 1, Now));
    Assert.That(result.Changes, Is.EqualTo(new ReviewChanges(RequestStatus.Approved, 1, Now, null)));
}

// MSTest
[TestMethod]
public void DecideReview_ApprovePendingRequest_ReturnsApprovedChanges()
{
    var result = ReviewRules.DecideReview(RequestStatus.Pending, new ReviewCommand(ReviewDecision.Approve, 1, Now));
    Assert.AreEqual(new ReviewChanges(RequestStatus.Approved, 1, Now, null), result.Changes);
}
```

**ตัวอย่าง 2 — Boundary value**

```csharp
// xUnit                              // NUnit                         // MSTest
[Theory]                              [TestCase(499)]                  [TestMethod]
[InlineData(499)]                     [TestCase(500)]                  [DataRow(499)]
[InlineData(500)]                                                      [DataRow(500)]
public void DecideReview_ReasonLengthWithinLimit_IsAccepted(int length)
{
    var result = ReviewRules.DecideReview(RequestStatus.Pending,
        new ReviewCommand(ReviewDecision.Reject, 1, Now, new string('x', length)));
    Assert.Null(result.Error);        // NUnit: Assert.That(result.Error, Is.Null);   MSTest: Assert.IsNull(result.Error);
}
```

**ตัวอย่าง 3 — Setup + Mock + Async exception**

```csharp
// xUnit: constructor                         // NUnit: [SetUp]                 // MSTest: [TestInitialize]
public RequestsServiceTests()                 [SetUp] public void SetUp()      [TestInitialize] public void SetUp()
{
    _repository = Substitute.For<IRequestsRepository>();
    _service = new RequestsService(_repository, Substitute.For<IClock>(), Substitute.For<IReviewNotifier>());
}

// xUnit
[Fact] public async Task GetByIdAsync_AnotherUsersRequest_ThrowsNotFound()
    => await Assert.ThrowsAsync<NotFoundException>(() => _service.GetByIdAsync(new Actor(3, Role.User), 7));
// NUnit
[Test] public void GetByIdAsync_AnotherUsersRequest_ThrowsNotFound()
    => Assert.ThrowsAsync<NotFoundException>(() => _service.GetByIdAsync(new Actor(3, Role.User), 7));
// MSTest
[TestMethod] public async Task GetByIdAsync_AnotherUsersRequest_ThrowsNotFound()
    => await Assert.ThrowsExactlyAsync<NotFoundException>(() => _service.GetByIdAsync(new Actor(3, Role.User), 7));
```

**คำถามชวนคุยในห้อง:** ทีมใช้อะไรอยู่แล้ว? (ใช้ตัวเดิมดีกว่าเปลี่ยน) · xUnit สร้าง Instance ใหม่ทุก Test → State ไม่รั่วข้าม Test โดยไม่ต้องจำ `[SetUp]` · NUnit `Assert.That(..., Is.…)` อ่านเป็นประโยค · MSTest มากับ Visual Studio template และ Microsoft ดูแลเอง — ทั้ง 3 ตัวรองรับ `dotnet test`, Test Explorer, coverlet และ SonarQube เหมือนกัน

## Moq vs NSubstitute (สรุปสั้น)

| | Moq | NSubstitute |
|---|---|---|
| สร้าง | `var m = new Mock<IClock>(); ... m.Object` | `var s = Substitute.For<IClock>();` (ใช้เป็น Interface ได้เลย) |
| กำหนดค่าที่คืน | `m.Setup(c => c.Now()).Returns(Now)` | `s.Now().Returns(Now)` |
| Async | `.ReturnsAsync(x)` | `.Returns(x)` |
| Verify | `m.Verify(x => x.M(...), Times.Once)` | `await s.Received(1).M(...)` |
| ห้ามเรียก | `Times.Never` / `VerifyNoOtherCalls()` | `DidNotReceive()` |
| Strict mode | `new Mock<T>(MockBehavior.Strict)` — เรียกที่ไม่ได้ Setup = Exception | ไม่มี (คืนค่า Default เสมอ) |

ดูผลต่างของ Strict vs Loose ตอน Test fail ได้ใน [Case 2](2_case_mock_service_moq_nsubstitute.md) ข้อ 6

---
ถัดไป: [Case 1 — Unit test Business rules](1_case_unit_test_domain_rules.md)
