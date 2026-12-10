# Case 4 — Code Coverage ด้วย coverlet + ส่งให้ SonarQube (.NET) · Module 2

| | |
|---|---|
| **ทดสอบอะไร** | วัด Line / Branch coverage ของ `Rms.Domain` และ `Rms.Application` · อ่านรายงานหา Branch ที่ยังไม่ถูกทดสอบ · เขียน Test เพิ่มจน Branch coverage ของ Domain = 100% · เตรียมไฟล์ให้ SonarQube |
| **ไฟล์ Config** | `training/dotnet/coverlet.runsettings` (Format `cobertura,opencover`, นับเฉพาะ `[Rms.Domain]*` และ `[Rms.Application]*`) · `dotnet-tools.json` (ReportGenerator, SonarScanner for .NET) |
| **Package** | `coverlet.collector` 10.1.1 (อยู่ในทั้ง 2 Test project แล้ว) |
| **รัน** | `cd training/dotnet && dotnet test --collect:"XPlat Code Coverage" --settings coverlet.runsettings --results-directory TestResults` |

> ไม่มี `--settings` ก็ได้ — coverlet จะออกเฉพาะ `coverage.cobertura.xml` (ค่าเริ่มต้น)

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รันคำสั่งด้านบน | **Pass** ทั้ง 2 Project และมีส่วน `Attachments:` บอกที่อยู่ไฟล์ — 1 Folder (ชื่อเป็น GUID) ต่อ 1 Test project ในแต่ละ Folder มี `coverage.cobertura.xml` และ `coverage.opencover.xml` |
| 2 | เปิด `TestResults/<guid>/coverage.cobertura.xml` ของ **Rms.Domain.Tests** (ไฟล์ที่มี `<source>…/src/Rms.Domain/</source>` อย่างเดียว) ดูบรรทัดที่ 2 | `<coverage line-rate="1" branch-rate="0.95" ... lines-covered="72" lines-valid="72" branches-covered="38" branches-valid="40">` — **Line 100% แต่ Branch 95%** |
| 3 | หาบรรทัดที่ Branch ไม่ครบ: ค้นคำว่า `condition-coverage="50%` ในไฟล์เดียวกัน | เจอ `RequestValidation.cs` บรรทัด 25 (`condition-coverage="50% (2/4)"`) = `var trimmedDescription = description?.Trim() ?? string.Empty;` — ยังไม่มี Test ที่ส่ง `description` เป็น `null` |
| 4 | เขียน Test ใหม่ใน `RequestValidationTests.cs` ชื่อ `ValidateNewRequest_NullDescription_ReturnsDescriptionRequired` (ดูเฉลย) แล้วรันข้อ 1 ใหม่ (ลบ `TestResults` ก่อน) | **Pass** 78 tests ใน Rms.Domain.Tests และ `<coverage line-rate="1" branch-rate="1" ... branches-covered="40" branches-valid="40">` |
| 5 | (เสริม) ทำ HTML report: `dotnet tool restore` แล้ว `dotnet reportgenerator -reports:"TestResults/*/coverage.cobertura.xml" -targetdir:coverage -reporttypes:"Html;TextSummary"` | เปิด `coverage/index.html` ได้ · `coverage/Summary.txt` (ก่อนทำข้อ 4): `Line coverage: 86.4%` · `Branch coverage: 82.5% (71 of 86)` · `Rms.Domain 100%` · `Rms.Application 82.1%` |
| 6 | ใน `coverage/Summary.txt` หรือ HTML ดูว่า Class ไหน **0%** | `PendingReminderJobBefore 0%`, `HttpClientAdapter 0%`, `SystemClock 0%`, `RandomReminderIdGenerator 0%`, `ReminderOptions 0%` — คุยกันว่าตัวไหน "ควร" มี Unit test |

ผลจริงของข้อ 1 (บางส่วน):

```text
Passed!  - Failed:     0, Passed:    77, Skipped:     0, Total:    77, Duration: 97 ms - Rms.Domain.Tests.dll (net10.0)
Passed!  - Failed:     0, Passed:    30, Skipped:     1, Total:    31, Duration: 255 ms - Rms.Application.Tests.dll (net10.0)

Attachments:
  C:\inh\ktv-full-stack\demo-quality-security\training\dotnet\TestResults\5cb86848-20ec-446a-af8a-83f184a71ffa\coverage.cobertura.xml
  C:\inh\ktv-full-stack\demo-quality-security\training\dotnet\TestResults\5cb86848-20ec-446a-af8a-83f184a71ffa\coverage.opencover.xml
  C:\inh\ktv-full-stack\demo-quality-security\training\dotnet\TestResults\48aac1a7-3aed-4f26-b70d-4c86dcf1c3b5\coverage.cobertura.xml
  C:\inh\ktv-full-stack\demo-quality-security\training\dotnet\TestResults\48aac1a7-3aed-4f26-b70d-4c86dcf1c3b5\coverage.opencover.xml
```

> หมายเหตุ: Report ของ `Rms.Application.Tests` นับ `Rms.Domain` ด้วย (ถูกเรียกผ่าน Service) — ReportGenerator และ SonarQube รวมหลายไฟล์ให้เอง

**สิ่งที่ได้เรียนรู้:**

- **Line 100% ≠ ทดสอบครบ** — `?.` และ `??` ซ่อน Branch ไว้ในบรรทัดเดียว (ข้อ 2–3) ดู Branch coverage ด้วยเสมอ
- Coverage บอกว่า "บรรทัดไหน **ไม่เคย** ถูกรัน" — ไม่ได้บอกว่า Assert ถูกต้อง: Test ที่ไม่มี `Assert` เลยก็ได้ Coverage เท่ากัน (ใช้ Case 1 ข้อ "break the code" ตรวจคุณภาพ Test แทน)
- Class 0% (ข้อ 6) ไม่ได้แปลว่าต้องเขียน Test ทุกตัว: `HttpClientAdapter` / `SystemClock` เป็น Adapter บาง ๆ ที่เหมาะกับ Integration test มากกว่า ส่วน `PendingReminderJobBefore` คือเหตุผลที่ต้อง Refactor (Case 3)

## ส่งให้ SonarQube

### ข้อเท็จจริงที่ตรวจแล้ว (2026-12-10)

| เรื่อง | ผล | ที่มา |
|---|---|---|
| SonarQube **Community Build** วิเคราะห์ C# ได้ไหม | **ได้** — "C# analysis is available in all editions of SonarQube, including SonarQube Community Build" · C# 1–14 fully supported | docs.sonarsource.com → Community Build → Languages → C# |
| Server ในเครื่อง (Module 4) มี C# analyzer จริงไหม | **มี** — Container `sonarqube:26.11.0.134175-community` มี `sonar-csharp-plugin-10.35.0.4138.jar` (และ `sonar-vbnet-plugin`) ใน `/opt/sonarqube/lib/extensions` | `docker exec rms-sonarqube ls /opt/sonarqube/lib/extensions` |
| ใช้ `sonar-scanner-cli` ตัวเดียวกับ Module 4 ได้ไหม | **ไม่ได้** — "C# analysis requires the SonarScanner for .NET. The SonarScanner CLI does not support C# or VB.NET analysis." | หน้าเดียวกัน |
| Scanner ตัวไหน | **SonarScanner for .NET** (`dotnet-sonarscanner`, ใช้ 12.1.0 ใน Lab) — ทำงาน 3 ขั้น `begin` → `dotnet build` → `end` (Hook เข้า MSBuild เพื่อรัน Roslyn analyzer ระหว่าง Build) ไม่ได้อ่าน `sonar-project.properties` | Scanners → .NET |
| Java | Scanner รุ่นปัจจุบัน**ดาวน์โหลด JRE เอง** (JRE auto-provisioning) — ห้องที่ไม่มี Internet ต้องปิด Auto-provisioning แล้วใช้ Java ในเครื่อง | Scanners → .NET → Installing |
| Coverage parameter | `sonar.cs.opencover.reportsPaths` = "OpenCover **or Coverlet** coverage reports. When working with Coverlet, choose the opencover output format." · `sonar.cs.cobertura.reportsPaths` = Cobertura, "Wildcards are supported" | Test coverage parameters |
| Wildcard กับ `opencover` | เอกสารระบุว่า Property ที่ไม่ได้เขียนว่ารองรับ Wildcard = **ไม่รองรับ** และ `sonar.cs.opencover.reportsPaths` ไม่ได้เขียนไว้ → ใช้ Path เต็มของแต่ละไฟล์ (ด้านล่าง) | Test coverage parameters |

### ขั้นตอน (ใช้ Server ของ Module 4 — ยังไม่ได้รัน Scan จริงใน Lab นี้ ดูหมายเหตุ)

ต้องมี Token ของตัวเองก่อน (Module 4 Case 2: My Account → Security → Generate Token) แล้ว

```bash
cd training/dotnet
export SONAR_TOKEN=<your-token>                         # PowerShell: $env:SONAR_TOKEN = '<your-token>'
dotnet tool restore                                     # ติดตั้ง dotnet-sonarscanner 12.1.0 แบบ Local tool

dotnet sonarscanner begin /k:"rms-dotnet-training" /n:"RMS .NET Track (Training)" \
  /d:sonar.host.url="http://localhost:9000" /d:sonar.token="$SONAR_TOKEN" \
  /d:sonar.cs.opencover.reportsPaths="coverage/Rms.Domain.Tests.opencover.xml,coverage/Rms.Application.Tests.opencover.xml"

dotnet build --no-incremental

# coverlet ตั้งชื่อ Folder เป็น GUID → คัดลอกไปไว้ Path คงที่ที่บอก Scanner ไว้ (คำสั่งนี้ทดสอบแล้ว)
rm -rf TestResults coverage && mkdir -p coverage
for p in Rms.Domain.Tests Rms.Application.Tests; do
  dotnet test tests/$p --no-build --collect:"XPlat Code Coverage" --settings coverlet.runsettings --results-directory TestResults/$p
  cp TestResults/$p/*/coverage.opencover.xml coverage/$p.opencover.xml
done

dotnet sonarscanner end /d:sonar.token="$SONAR_TOKEN"
```

PowerShell (ขั้นคัดลอก Coverage — ทดสอบแล้ว):

```powershell
Remove-Item -Recurse -Force TestResults, coverage -ErrorAction SilentlyContinue; New-Item -ItemType Directory coverage | Out-Null
foreach ($p in 'Rms.Domain.Tests','Rms.Application.Tests') {
  dotnet test tests/$p --no-build --collect:"XPlat Code Coverage" --settings coverlet.runsettings --results-directory TestResults/$p
  Copy-Item (Get-ChildItem TestResults/$p -Recurse -Filter coverage.opencover.xml).FullName coverage/$p.opencover.xml
}
```

ทางเลือก (สั้นกว่า): ใช้ Cobertura ที่เอกสารระบุว่ารองรับ Wildcard แทน — `/d:sonar.cs.cobertura.reportsPaths="TestResults/**/coverage.cobertura.xml"` แล้วรัน `dotnet test --no-build --collect:"XPlat Code Coverage" --results-directory TestResults` ครั้งเดียว

ห้าม Commit Token · Project key `rms-dotnet-training` แยกจาก `request-management-system` ของ Module 4 (คนละ Scanner คนละ Project)

## เฉลย / คืนค่า

Test ข้อ 4:

```csharp
[Fact]
public void ValidateNewRequest_NullDescription_ReturnsDescriptionRequired()
{
    var errors = RequestValidation.ValidateNewRequest(ValidTitle, null);

    Assert.Equal("Description is required", errors["description"]);
}
```

- จะเก็บ Test นี้ไว้ก็ได้ (Test เพิ่ม ไม่ได้แก้ App) — ถ้าคืนค่า Lab ให้ลบออก แล้ว `dotnet test` ต้องได้ **77 + 30 (Skip 1)** เหมือนเดิม
- ลบไฟล์ที่สร้างขึ้น: `rm -rf TestResults coverage` (ทั้งคู่อยู่ใน `training/dotnet/.gitignore` แล้ว)

---
ผลด้านบนใช้ coverlet.collector 10.1.1, ReportGenerator 5.6.3, .NET SDK 10.0.404 · ข้อมูล SonarQube ตรวจกับเอกสาร Community Build และ Container 26.11.0.134175 ในเครื่อง · ก่อนหน้า: [Case 3](3_case_refactor_for_testability.md) · กลับ [README](README.md)
