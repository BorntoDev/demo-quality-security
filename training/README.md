# Training Material — Software Quality & Security Fundamentals

โฟลเดอร์นี้เก็บเนื้อหาประกอบการสอน 8 Modules โดยใช้ Request Management System (`apps/`) เป็นระบบตัวอย่าง

> **Branch `training/modules-4-7-8`:** Module 4, 7 และ 8 มี Workshop, Instructor Guide และ Reference Solution ครบแล้ว (ดูแต่ละโฟลเดอร์)
>
> **Phase 1** เตรียมเฉพาะ "จุดเชื่อม" ระหว่างโค้ดกับเนื้อหาการสอน: ชี้ตำแหน่งโค้ดที่ใช้สอน, เตรียม tool/config และ baseline test
> ยังไม่มี Lab Solutions, Complete Test Suite, Vulnerable Application และ Complete CI Pipeline

| Module | หัวข้อ | สิ่งที่เตรียมไว้ |
|---|---|---|
| [01](module-01/README.md) | Unit Testing | Business rules แบบ pure function + baseline unit tests (API / Web / Mobile) |
| [02](module-02/README.md) | Dependency Injection, Mocking & Coverage | Controller → Service → Repository, `Clock`, `HttpClient`, MSW, `MockClient`, coverage scripts |
| [03](module-03/) | Frontend & Mobile Testing | **Case 1–8** (`1_case_web_form_validation.md` … `8_case_e2e_flutter_integration_test.md`): RTL + MSW, Flutter widget test, Playwright, Flutter integration test, Before/After refactoring demo |
| [04](module-04/README.md) | Code Quality & Code Review | ESLint, `flutter analyze`, SonarQube (Community Build 26.11, verified) + properties, Before/After examples (`examples/`), code review checklist + comment labels, **MR Workshop RMS-142** (`workshop/start-workshop.sh`, starter/solution patches), instructor guide |
| [05](module-05/README.md) | Threat Modeling | Data flow diagram, trust boundaries, entry points, assets, existing controls |
| [06](module-06/README.md) | Application Security | Secure coding practices ที่มีใน base app + แนวทางแยก vulnerable version |
| [07](module-07/README.md) | DevSecOps | Security regression tests (`apps/api/test/security/`, `npm run test:security`), Semgrep / Trivy / ZAP scripts + real reports (`security-reports/`), GitLab CI starter + reference (`pipelines/`, ยังไม่ได้ทดสอบบน GitLab จริง), MR scenario patches, instructor guide |
| [08](module-08/) | Performance Testing | **Case 1–5** (`1_case_smoke_test.md` … `5_case_scaling_1_vs_3.md`), k6 smoke / load / stress / soak (`performance/k6/`), benchmark harness (`performance/bench/`), ผล Before/After ที่วัดจริง (`results/`), instructor guide |

## เตรียมเครื่องก่อนเรียน

ทำตาม [README หลัก](../README.md) ให้ระบบรันได้ แล้วตรวจสอบว่า

```bash
curl http://localhost:4000/api/health        # {"status":"ok","database":"up",...}
open http://localhost:3000                    # Login ด้วย user@example.com
```
