# Training Material — Software Quality & Security Fundamentals

โฟลเดอร์นี้เก็บเนื้อหาประกอบการสอน 8 Modules โดยใช้ Request Management System (`apps/`) เป็นระบบตัวอย่าง

> **Module 1, 2, 4, 7 และ 8** มี Workshop, Instructor Guide และ Reference Solution ครบแล้ว (ดูแต่ละโฟลเดอร์)
>
> **Module 3** มี Case 1–8 · **Module 5** มี worksheet + ตัวอย่างที่กรอกแล้ว + instructor guide · **Module 6** มี Case 1–6 + answer key + instructor guide
>
> Module 6 ใช้ **OWASP Juice Shop** เป็น vulnerable application (ไม่ได้สร้างแอปที่มีช่องโหว่เอง) แล้วเชื่อมต่อไปแก้ช่องโหว่บน RMS ใน Module 7

| Module | หัวข้อ | สิ่งที่เตรียมไว้ |
|---|---|---|
| [01](module-01/README.md) | Unit Testing | **Case 1–6** (API decide review, request rules/boundaries, permissions, web form validation, safe redirect, Flutter rules) + starters + solutions (API / Web / Mobile) + `scripts/verify-solutions.mjs`, instructor guide |
| [02](module-02/README.md) | Dependency Injection, Mocking & Coverage | **Case 1–5** (refactor for testability, NestJS testing module, MSW, Flutter `MockClient`/fake, coverage → SonarQube) + examples + solutions, instructor guide |
| [03](module-03/) | Frontend & Mobile Testing | **Case 1–8** (`1_case_web_form_validation.md` … `8_case_e2e_flutter_integration_test.md`): RTL + MSW, Flutter widget test, Playwright, Flutter integration test, Before/After refactoring demo |
| [04](module-04/) | Code Quality & Code Review | Hands-on Cases 1–2: Refactoring + tests, SonarQube (Community Build 26.11) — ทุกคน Scan RMS ในเครื่องตัวเองแล้วอ่านผล, Code review checklist |
| [05](module-05/README.md) | Threat Modeling | Data flow diagram, trust boundaries, entry points, assets, existing controls + worksheet (`worksheet.md` / `worksheet.html`), ตัวอย่างที่กรอก RMS แล้ว (`example-rms-filled.md`), instructor guide |
| [06](module-06/README.md) | Application Security (Hacking Lab) | **Case 1–6** บน OWASP Juice Shop (broken access control, authentication, sessions & tokens, SQL injection, XSS, CSRF/upload/misconfig), `docker-compose.juice-shop.yml`, answer key, instructor guide, บทเชื่อมไป Module 7 (`wrap-up-owasp-m7-bridge.md`) |
| [07](module-07/) | DevSecOps | Hands-on Cases `1_case_…` – `5_case_…` (SAST, DAST, SCA, security regression test, GitLab CI pipeline), `apps/api/test/security/`, pipelines + scripts + real scan reports |
| [08](module-08/) | Performance Testing | **Case 1–5** (`1_case_smoke_test.md` … `5_case_scaling_1_vs_3.md`), k6 smoke / load / stress / soak (`performance/k6/`), benchmark harness (`performance/bench/`), ผล Before/After (`results/`), instructor guide |

### เนื้อหาเสริม

| โฟลเดอร์ | สิ่งที่มี |
|---|---|
| [dotnet](dotnet/README.md) | .NET track ของ Module 1–2 (xUnit v3, Moq / NSubstitute, coverlet → SonarQube) สำหรับผู้เรียนสาย C# |
| [offline](offline/README.md) | ชุดเตรียมห้องเรียนที่ไม่มี Internet: prefetch, save/load Docker images, ตรวจความพร้อมเครื่องแบบไม่ต่อเน็ต |

## เตรียมเครื่องก่อนเรียน

ทำตาม [README หลัก](../README.md) ให้ระบบรันได้ แล้วตรวจสอบว่า

```bash
curl http://localhost:4000/api/health        # {"status":"ok","database":"up",...}
open http://localhost:3000                    # Login ด้วย user@example.com
```
