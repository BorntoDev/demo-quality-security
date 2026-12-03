# Training Material — Software Quality & Security Fundamentals

โฟลเดอร์นี้เก็บเนื้อหาประกอบการสอน 8 Modules โดยใช้ Request Management System (`apps/`) เป็นระบบตัวอย่าง

> **Phase 1 (ปัจจุบัน)** เตรียมเฉพาะ "จุดเชื่อม" ระหว่างโค้ดกับเนื้อหาการสอน: ชี้ตำแหน่งโค้ดที่ใช้สอน, เตรียม tool/config และ baseline test
> ยังไม่มี Lab Solutions, Complete Test Suite, Vulnerable Application และ Complete CI Pipeline

| Module | หัวข้อ | สิ่งที่เตรียมไว้ |
|---|---|---|
| [01](module-01/README.md) | Unit Testing | Business rules แบบ pure function + baseline unit tests (API / Web / Mobile) |
| [02](module-02/README.md) | Dependency Injection, Mocking & Coverage | Controller → Service → Repository, `Clock`, `HttpClient`, MSW, `MockClient`, coverage scripts |
| [03](module-03/README.md) | Frontend & Mobile Testing | RTL + MSW, Playwright, Flutter widget / integration test, **Before/After refactoring demo** |
| [04](module-04/README.md) | Code Quality & Code Review | ESLint, `flutter analyze`, SonarQube properties, Merge Request template, code review checklist |
| [05](module-05/README.md) | Threat Modeling | Data flow diagram, trust boundaries, entry points, assets, existing controls |
| [06](module-06/README.md) | Application Security | Secure coding practices ที่มีใน base app + แนวทางแยก vulnerable version |
| [07](module-07/) | DevSecOps | Hands-on Cases `1_case_…` – `5_case_…` (SAST, DAST, SCA, security regression test, GitLab CI pipeline), `apps/api/test/security/`, pipelines + scripts + real scan reports |
| [08](module-08/README.md) | Performance Testing | API สำหรับ k6, perf seed data, Docker resource limits, scale-out + load balancer |

## เตรียมเครื่องก่อนเรียน

ทำตาม [README หลัก](../README.md) ให้ระบบรันได้ แล้วตรวจสอบว่า

```bash
curl http://localhost:4000/api/health        # {"status":"ok","database":"up",...}
open http://localhost:3000                    # Login ด้วย user@example.com
```
