# Case 5 — Coverage → SonarQube และสิ่งที่ Coverage บอกไม่ได้ (หัวข้อ 2.4)

| | |
|---|---|
| **ทำอะไร** | **A.** สร้าง Coverage report (`lcov.info` + HTML) ของ API / Web · **B.** ส่งเข้า SonarQube ด้วยขั้นตอนเดียวกับ [Module 4 Case 2](../module-04/2_case_sonarqube_read_issues.md) ข้อ 1–4 แล้วอ่าน **Coverage อย่างเดียว** (เกรด / Issue เป็นของ Module 4) · **C.** Test ที่ได้ Coverage **100%** แต่ไม่ตรวจอะไรเลย |
| **ไฟล์** | `sonar-project.properties` (Root — `sonar.javascript.lcov.reportPaths`, `sonar.coverage.exclusions`) · `apps/api/vitest.config.ts` / `apps/web/vitest.config.mts` (`coverage.reporter: ['text', 'html', 'lcov']`) · `training/module-02/examples/src/02-coverage-limits/` |
| **รัน** | `(cd apps/api && npm run test:cov)` · `(cd apps/web && npm run test:cov)` · Scan ตามข้อ 4 · `cd training/module-02/examples && npm run cov:no-assertion` |

> **Server / Scanner / Token ใช้ชุดเดียวกับ Module 4** — SonarQube Community Build **26.11.0.134175** (`sonarqube:26.11.0.134175-community`) + `sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0` · ถ้าเปิด Server ไว้ตั้งแต่ Module 2 แล้ว Module 4 ใช้ต่อได้เลย (`docker stop` / `docker start rms-sonarqube` — **อย่า** `docker rm`)

## ลองทำ — A + B: Coverage ในเครื่อง แล้วส่งเข้า SonarQube

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | **เปิด SonarQube + สร้าง Token** — ทำตาม [Module 4 Case 2](../module-04/2_case_sonarqube_read_issues.md) **ข้อ 1–2** (เปิดตั้งแต่ต้น Module — start 1–2 นาที) · เครื่อง Disk ว่างน้อย เพิ่ม `-e SONAR_SEARCH_JAVAADDITIONALOPTS=-Dcluster.routing.allocation.disk.threshold_enabled=false` | http://localhost:9000/api/system/status → `"status":"UP"` · `export SONAR_TOKEN=<your-token>` (ห้าม commit / ห้ามพิมพ์ลงไฟล์) |
| 2 | **Coverage ในเครื่อง** (ที่ Root): `(cd apps/api && npm run test:cov)` | `Tests  10 passed (10)` แล้วตาราง `% Coverage report from v8` · `Lines        : 17.3% ( 59/341 )` · แถว `...w-notifier.ts`: % Stmts 14.28 · % Branch 12.5 · % Funcs 0 · % Lines 14.28 · Uncovered `23-43` |
| 3 | `(cd apps/web && npm run test:cov)` แล้วเปิด `apps/web/coverage/index.html` ใน Browser | `Tests  27 passed (27)` · `Lines        : 31.17% ( 159/510 )` · HTML: คลิกไฟล์ → บรรทัดแดง = ไม่เคยรัน · `I` / `E` = ฝั่ง if / else ที่ไม่เคยเข้า |
| 4 | **Scan** — ทำตาม Module 4 Case 2 **ข้อ 3–4** (`test:cov` + `lint:report` ทั้ง 2 App แล้ว Scan ที่ Root) · **Windows (Git Bash)** ใช้คำสั่งด้านล่าง | `INFO  Sensor JavaScript/TypeScript Coverage [javascript]` · `INFO  Analysing [/src/apps/web/coverage/lcov.info, /src/apps/api/coverage/lcov.info]` · ... · `INFO  ANALYSIS SUCCESSFUL` · `INFO  EXECUTION SUCCESS` (Windows ใช้เวลา ~4 นาที) |
| 5 | **อ่าน Coverage** — http://localhost:9000 → **Request Management System (Training)** → Summary → Overall Code → คลิกตัวเลข **Coverage** | **27.9%** · หน้า Measures → Coverage: Line coverage **27.7%** · Condition coverage **28.2%** · Lines to cover **972** · Uncovered lines **703** · Conditions to cover **602** · Uncovered conditions **432** |
| 6 | ในหน้า Measures เลือกมุมมอง **List** (หรือแท็บ Code) แล้วหา `apps/api/src/notifications/review-notifier.ts` → คลิกเปิดไฟล์ | Coverage **13.6%** (Line 14.3% · Condition 12.5% · 12 จาก 14 บรรทัดไม่ถูกรัน) · แถบซ้ายของ Code: แดง = ไม่ถูกรัน · เหลือง = เงื่อนไขเข้าไม่ครบทุกทาง |
| 7 | **(เสริม) เพิ่ม Test แล้วดูตัวเลขขยับ** — copy ไฟล์ Test ของ [Case 2](2_case_nestjs_testing_module.md) + [Case 3](3_case_web_msw.md) เข้า App (4 ไฟล์) → รันข้อ 2–4 ซ้ำ | API `Tests  17 passed (17)` · `Lines : 21.99% ( 75/341 )` · Web `Tests  40 passed (40)` · `Lines : 37.25% ( 190/510 )` |
| 8 | Refresh หน้า Summary แล้วเปิด Measures → Coverage อีกครั้ง | Coverage 27.9% → **33.4%** (Uncovered lines 703 → 651 · Uncovered conditions 432 → 398) · `review-notifier.ts` 13.6% → **90.9%** (Line **100%** แต่ Condition **75.0%** — ยังมีทางที่ไม่ถูกทดสอบ ดู Case 2 ข้อ 10) · `apps/web/src/features/auth/session.ts` 0.0% → **81.8%** · `apps/web/src/lib/http.ts` 48.6% → **82.9%** |
| — | **คืนค่า** — ลบ 4 ไฟล์ที่ copy (ดู "เฉลย / คืนค่า") → `test:cov` ทั้ง 2 App → Scan อีกครั้ง | Coverage กลับเป็น **27.9%** (ตัวเลขที่ Module 4 ใช้) |

### คำสั่ง Scan บน Windows (Git Bash) — Verified

```bash
# ที่ Root ของ Repo (โฟลเดอร์ที่มี sonar-project.properties)
export SONAR_TOKEN=<your-token>
MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W):/src" -w /src -e SONAR_HOST_URL=http://host.docker.internal:9000 -e SONAR_TOKEN sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0
```

- `MSYS_NO_PATHCONV=1` — กัน Git Bash แปลง `/src` เป็น `C:/Program Files/Git/src` · `$(pwd -W)` = path แบบ Windows (`C:/…`) ที่ Docker Desktop เข้าใจ
- Mount เป็น `/src` (ไม่ใช่ path เดิมแบบ Linux/macOS) → **Coverage import ได้ปกติ** (`lcov.info` เก็บ path แบบ relative `src\…`) แต่ **ESLint issue ถูกทิ้ง** — Scanner เตือน `WARN  No input file found for C:\inh\…\apps\api\src\… No ESLint issues will be imported on this file.` เพราะ `reports/eslint.json` เก็บ absolute path แบบ `C:\…` · Module 2 อ่านแค่ Coverage จึงไม่กระทบ (Module 4: Issue `S8786` เป็นกฎของ Sonar เอง ยังขึ้นปกติ)
- PowerShell (ยังไม่ได้ทดสอบ): `$env:SONAR_TOKEN='<your-token>'; docker run --rm -v "${PWD}:/src" -w /src -e SONAR_HOST_URL=http://host.docker.internal:9000 -e SONAR_TOKEN sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0`
- Linux / macOS: ใช้คำสั่งใน Module 4 Case 2 ข้อ 4 (`-v "$PWD:$PWD" -w "$PWD"`)
- ห้ามแก้ / ลบไฟล์ใน `apps/` ระหว่าง Scan — เจอ `ENOENT: no such file or directory, open '/src/apps/…'` → `EXECUTION FAILURE` (เจอจริงตอนเตรียมเอกสาร)

### SonarQube คิด Coverage อย่างไร

```text
Coverage = (บรรทัดที่ถูกรัน + เงื่อนไขที่ถูกรัน) / (Lines to cover + Conditions to cover)
         = ((972 − 703) + (602 − 432)) / (972 + 602)
         = (269 + 170) / 1574 = 27.9%
```

- SonarQube **ไม่รัน Test เอง** — อ่าน `lcov.info` ที่ระบุใน `sonar.javascript.lcov.reportPaths` · ถ้าไม่ได้รัน `test:cov` ก่อน จะได้ตัวเลขของ Report เก่า (หรือ 0%)
- `npm run test:cov` ที่มี Test **Fail** จะ **ไม่เขียน** Report ใหม่ (Vitest `coverage.reportOnFailure` ค่าเริ่มต้น `false`) → Scan ได้ตัวเลขเก่าโดยไม่รู้ตัว
- ไฟล์ใน `sonar.coverage.exclusions` (`main.ts`, `*.module.ts`, `*.dto.ts`, `layout.tsx`) ไม่ถูกนับ — ตรงกับ `coverage.exclude` ใน Vitest config
- ตัวเลขของ Vitest กับ SonarQube ไม่เท่ากันเป๊ะ (Vitest 17.3% / 31.17% แยก App, นับ Statement · SonarQube รวม 2 App + นับ Condition) — ใช้ดู **แนวโน้ม** ไม่ใช่เทียบทศนิยม
- Quality Gate **Sonar way** ตรวจ Coverage ≥ 80% บน **New Code** เท่านั้น — โค้ดเก่าไม่ต้องไล่ให้ถึง 80% แต่โค้ดที่แตะใหม่ต้องมี Test
- **Flutter:** Community Build ไม่มี Dart analyzer → ใช้ `flutter test --coverage` + `genhtml coverage/lcov.info -o coverage/html` ในเครื่อง ([Case 4](4_case_flutter_mockclient_fake.md#coverage-ของ-flutter))

## ลองทำ — C: Coverage 100% ไม่ได้แปลว่า Test ดี

ไฟล์ `examples/src/02-coverage-limits/sla-status.ts` มีขอบเขต 2 จุด (40 ชม. = `DUE_SOON`, 48 ชม. = `OVERDUE`) และมี Test 3 ชุด:

| ไฟล์ | เนื้อหา |
|---|---|
| `sla-status.no-assertion.test.ts` | เรียก `slaStatus(10)`, `(45)`, `(50)` — **ไม่มี `expect` เลย** |
| `sla-status.weak.test.ts` | มี `expect` แต่ใช้ค่าห่างขอบ (10 / 45 / 50) |
| `sla-status.boundaries.test.ts` | ทดสอบขอบทั้ง 2 ฝั่ง (39.9 / 40 / 47.9 / 48 — Module 1: Boundary Value Analysis) |

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 9 | `cd training/module-02/examples && npm run cov:no-assertion` | **Pass** `Tests  1 passed (1)` · แถว `sla-status.ts`: % Stmts 100 · % Branch 100 · % Funcs 100 · % Lines 100 — Line **และ** Branch 100% จาก Test ที่ไม่ตรวจอะไรเลย |
| 10 | `npm run cov:weak` แล้ว `npm run cov:boundaries` | ทั้งคู่ **Pass** และ 100% / 100% / 100% / 100% เหมือนกัน |
| 11 | **แก้ App**: ใน `sla-status.ts` ตรง `// ลองทำ (Case 5)` เปลี่ยน `if (waitedHours >= OVERDUE_AFTER_HOURS)` เป็น `>` แล้วรัน 3 คำสั่งซ้ำ | `cov:no-assertion` **Pass** (100%) · `cov:weak` **Pass** (100%) · `cov:boundaries` **Fail** 1 test — `48 h → OVERDUE` · `Expected: "OVERDUE"` `Received: "DUE_SOON"` · `Tests  1 failed \| 5 passed (6)` (Vitest ไม่พิมพ์ตาราง Coverage เมื่อ Test Fail) |
| 12 | คืนค่า → `npm test` | **Pass** `Tests  31 passed (31)` |

### Coverage บอกอะไรได้ / ไม่ได้

| บอกได้ | บอกไม่ได้ |
|---|---|
| บรรทัด / เงื่อนไขไหน **ไม่เคยถูกรัน** เลย → จุดที่แน่ใจได้ว่ายังไม่มี Test (`review-notifier.ts` 13.6%) | บรรทัดที่รันแล้ว **ถูกตรวจผล** หรือไม่ (ข้อ 9 — ไม่มี `expect` ก็ 100%) |
| แนวโน้มเมื่อเพิ่ม / ลบ Test (ข้อ 7–8) | ทดสอบ **ค่าขอบ** ครบไหม (ข้อ 11 — `weak` 100% แต่ไม่จับ `>=` → `>`) |
| โค้ดใหม่ใน MR มี Test หรือไม่ (Quality Gate บน New Code) | Requirement ที่ **ไม่มีโค้ด** เลย (ลืมเขียน Feature / ลืม Validation) — ไม่มีบรรทัดให้วัด |
| | Test ผ่าน "ด้วยเหตุผลผิด" (Case 1 ข้อ 5, Case 3 ข้อ 2) · Mock ที่ไม่ตรงกับของจริง (Case 2 ข้อ 8) |
| | คุณภาพของ Integration / UI / Security — Unit coverage สูงแต่ระบบจริงพังได้ |

ป้องกัน "Coverage ปลอม": Code review ดูที่ `expect` · lint rule `vitest/expect-expect` (ไม่ได้ตั้งไว้ใน Repo นี้) · `expect.hasAssertions()` · Mutation testing (เช่น Stryker — แก้โค้ดอัตโนมัติแบบข้อ 11 แล้วดูว่า Test จับได้ไหม)

**สิ่งที่ได้เรียนรู้:** SonarQube แค่ "อ่าน" `lcov.info` ที่ Test สร้าง — ตัวเลขดีได้เท่ากับ Test ที่สร้างมัน · Coverage ต่ำ = สัญญาณแน่นอนว่าขาด Test · Coverage สูง ≠ Test ดี — ใช้เป็นเครื่องหาจุดที่ยังไม่ได้ Test ไม่ใช่เป้าหมาย

## เฉลย / คืนค่า

- ลบไฟล์ Test ที่ copy (ข้อ 7): `rm apps/api/src/notifications/review-notifier.spec.ts apps/api/src/requests/requests.service.fake-repository.spec.ts apps/web/src/features/requests/api.msw.test.ts apps/web/src/lib/time-and-env.test.ts`
- `git status --short apps` และ `git diff -- apps` ต้องว่าง → `test:cov` ทั้ง 2 App → Scan ซ้ำ → Coverage 27.9%
- `examples/`: `git checkout -- training/module-02/examples/src` → `npm test` 31 passed
- ปิด Server (ข้อมูลยังอยู่ให้ Module 4): `docker stop rms-sonarqube`

---
ผลด้านบนใช้ SonarQube Community Build 26.11.0.134175 · SonarScanner CLI 8.5.0 (image `12.5.0.4351_8.5.0`) · Vitest 4.1.12 · Node 24 · Windows 11 + Git Bash + Docker Desktop · ก่อนหน้า: [Case 4 — Flutter](4_case_flutter_mockclient_fake.md) · ถัดไป: [Module 4 Case 2](../module-04/2_case_sonarqube_read_issues.md) ข้อ 5 (อ่านเกรด + Triage)
