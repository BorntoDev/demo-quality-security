# Module 7 — DevSecOps

## คำสั่งมาตรฐาน (ใช้เป็น job ใน pipeline)

| Stage | API (`apps/api`) | Web (`apps/web`) | Mobile (`apps/mobile`) |
|---|---|---|---|
| Install | `npm ci` | `npm ci` | `flutter pub get` |
| Lint | `npm run lint` | `npm run lint` | `flutter analyze` |
| Type check | `npm run typecheck` | `npm run typecheck` | (รวมใน analyze) |
| Unit test + coverage | `npm run test:cov` | `npm run test:cov` | `flutter test --coverage` |
| Integration test | `npm run test:e2e` (ต้องมี PostgreSQL + seed) | — | — |
| E2E | — | `npm run test:e2e` (ต้องมีระบบที่รันอยู่) | `flutter test integration_test` |
| Build | `npm run build` / `docker build apps/api` | `npm run build` / `docker build apps/web` | `flutter build apk` / `flutter build web` |
| Reports | `npm run lint:report` → `reports/eslint.json` | `npm run lint:report` | — |

## Pipeline Starter

[`gitlab-ci.starter.yml`](gitlab-ci.starter.yml) เป็น **โครง** ของ pipeline (stages + ตัวอย่าง job บางส่วน + TODO) สำหรับใช้ใน Workshop
คัดลอกไปเป็น `.gitlab-ci.yml` ที่ root เมื่อเริ่ม Workshop

เครื่องมือที่ใช้ต่อยอดใน Workshop ได้: SonarQube (quality gate), `npm audit` / OWASP Dependency-Check (SCA), Semgrep (SAST), Gitleaks (secret scanning), Trivy (container image scan), OWASP ZAP (DAST กับ `http://localhost:3000`)
