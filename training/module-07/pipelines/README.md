# Module 7 — GitLab CI Pipelines

> **Not verified on a real GitLab instance.** ยังไม่ได้ทดสอบกับ GitLab / GitLab Runner จริง — ตรวจได้เท่าที่ทำได้โดยไม่มี GitLab
> (ตาราง "Verification" ด้านล่าง) ผลจาก gitlab-ci-local / local scripts **ไม่ใช่** ผลของ GitLab pipeline

| ไฟล์ | ใช้เมื่อ |
|---|---|
| [`gitlab-ci.starter.yml`](gitlab-ci.starter.yml) | จุดเริ่มของ [Case 5](../5_case_gitlab_ci_pipeline.md) — รันผ่าน (เขียว) ได้ทันที: lint + typecheck (API/Web) + API unit test พร้อม `ลองทำ (Case 5, ขั้นที่ N)` |
| [`gitlab-ci.reference.yml`](gitlab-ci.reference.yml) | Reference Solution — lint, typecheck, unit, component, security regression (postgres service), coverage + JUnit report, SonarQube (Quality Gate), SAST, SCA, build, DAST |

ใช้งาน: คัดลอกไปเป็น `.gitlab-ci.yml` ที่ root **ใน workshop branch ของตัวเอง** (`../scripts/create-workshop-branch.sh`)
— repository นี้ตั้งใจไม่มี `.gitlab-ci.yml` ที่ root

## Pipeline (reference)

```text
lint ──────────► test ─────────────────────► quality ─────► security ─────► build ─────► dast
api:lint          api:unit (JUnit+coverage)  sonarqube        sast:semgrep     api:build    dast:zap-baseline
api:typecheck     web:test (unit+component)   (needs: test     sca:trivy        web:build    (rules: DAST_TARGET_URL,
web:lint          api:security-regression      + lint jobs)    (needs: [] →                   allow_failure: true,
web:typecheck       (services: postgres)                        start at once)                 needs: builds)
mobile:analyze*   mobile:test*                              * rules: changes in apps/mobile (และทุกครั้งบน default branch)
```

## CI/CD variables (Settings → CI/CD → Variables)

| Variable | ค่า | Flags | ถ้าไม่ตั้ง |
|---|---|---|---|
| `SONAR_HOST_URL` | URL ของ SonarQube ที่ Runner เข้าถึงได้ | — | job `sonarqube` ไม่ถูกสร้าง |
| `SONAR_TOKEN` | analysis token ของ SonarQube | **Masked** (และ Protected ถ้ารันเฉพาะ protected branch) | job `sonarqube` ไม่ถูกสร้าง |
| `DAST_TARGET_URL` | URL ของ **training environment ที่ได้รับอนุญาตเท่านั้น** | — | job `dast:zap-baseline` ไม่ถูกสร้าง |

ไม่มี secret อื่นในไฟล์: `api:security-regression` ใช้ PostgreSQL service แบบ `trust` (container ใช้ครั้งเดียวทิ้ง) และสุ่ม
`JWT_SECRET` / `SEED_DEMO_PASSWORD` ใหม่ทุก job ด้วย `/dev/urandom`

## Runner ที่ต้องมี

- Docker executor (ต้องรองรับ `image:` และ `services:`) — shared runner ของ GitLab.com หรือ self-managed runner
- RAM ≥ 4 GB ต่อ job ที่รันพร้อมกัน (`web:build`, `sonarqube`), disk สำหรับ image: semgrep ~1.6 GB, sonar-scanner ~1.4 GB, ZAP ~3.5 GB
- Network ออกไปที่: registry.npmjs.org, semgrep.dev (ruleset `p/default`), mirror.gcr.io (Trivy DB), fonts.googleapis.com
  (`next/font` ตอน `web:build`), storage.googleapis.com (Flutter SDK) และ SonarQube / training environment
- `dast:zap-baseline` ต้องเข้าถึง `DAST_TARGET_URL` ได้ — ถ้า training environment อยู่บนเครื่องผู้สอน ให้ใช้ self-managed runner บนเครือข่ายเดียวกัน

## GitLab Free — อะไรใช้ได้ (ตรวจจาก docs.gitlab.com, 2026-12-03)

| Feature | Free | หมายเหตุ |
|---|---|---|
| SAST template (`Jobs/SAST.gitlab-ci.yml`, Semgrep-based analyzer) | ✓ | Free/Premium: scan + **ดาวน์โหลด JSON report** — MR widget / Security tab / Vulnerability Management = Ultimate |
| Pipeline secret detection | ✓ | ผลใน MR / Security tab = Ultimate |
| Container Scanning (Trivy) | ✓ | JSON report artifact — แสดงใน MR / Security tab = Ultimate |
| Dependency Scanning | ✗ | Ultimate |
| DAST (browser-based / API security) | ✗ | Ultimate — จึงใช้ OWASP ZAP ใน job ธรรมดา |
| `artifacts:reports:junit` → Test summary ใน MR, Tests tab ใน pipeline | ✓ | |
| `coverage:` regex + `coverage_report` (Cobertura) → coverage ใน diff | ✓ | Approval rule `Coverage-Check` = Premium/Ultimate |
| **Pipelines must succeed** (Settings → Merge requests → Merge checks) | ✓ | ปิดอยู่จนกว่าจะเปิด — pipeline ที่ fail จะ block merge เมื่อเปิดเท่านั้น |
| Merge request approvals | ✓ (optional) | **Required** approval rules = Premium/Ultimate |
| Security policies (scan execution / merge request approval policies) | ✗ | Ultimate |

เพราะ Free tier ไม่มี Security tab: pipeline นี้จึงให้ **job fail** เป็นตัวบอกว่าไม่ผ่าน Security Policy และเก็บ report เป็น artifact ให้ดาวน์โหลด

## Keywords ที่ใช้ใน Workshop

`stages` · jobs · `script` · `image` · `services` · `cache` · `artifacts` (`paths`, `reports:junit`, `reports:coverage_report`, `when: always`) ·
`rules` · `needs` · `allow_failure` — นอกจากนี้มี `extends` (template), `workflow:rules` (กัน pipeline ซ้ำ branch + MR), `variables`,
`coverage`, `interruptible` ซึ่งอธิบายสั้น ๆ ใน comment

## Verification (ไม่มี GitLab จริง)

| ตรวจอะไร | วิธี | ผล |
|---|---|---|
| YAML syntax + schema | `check-jsonschema --schemafile ci.json` (schema จาก gitlab.com `master`, 2026-12-03) | starter ✓, reference ✓ (ทดลองใส่ key ผิด → schema จับได้) |
| Jobs / rules / needs | `gitlab-ci-local --list` | ไม่มี variables: 13 jobs (ไม่มี sonarqube, dast) · ตั้ง `SONAR_*`, `DAST_TARGET_URL`: 15 jobs |
| รัน job จริงใน image เดียวกัน | `gitlab-ci-local <job>` (Docker) | ผ่าน: api/web lint + typecheck, api:unit, web:test (coverage regex อ่านค่า `Lines` ได้), api:build, web:build, sonarqube (QG PASSED และ FAILED เมื่อใช้ gate ทดลอง), dast:zap-baseline (ตอนนั้นกฎ 10024 ยังเป็น WARN — ตอนนี้เป็น FAIL จึงคาดว่า job นี้จะ fail แบบ `allow_failure` จนกว่าจะแก้ฟอร์ม Login) · **fail ตามที่คาด**: sast:semgrep (1 finding), sca:trivy (HIGH 1) → หลัง apply fix patches ผ่านทั้งคู่ |
| `api:security-regression` | `../scripts/run-security-regression.sh` (script เดียวกับ job, postgres alias บน private network) | 37 passed — gitlab-ci-local รัน job นี้ไม่ได้เพราะ network ของ services ไม่มี internet สำหรับ `npm ci` |
| `mobile:*` | `flutter analyze` / `flutter test --coverage` ด้วย Flutter 3.50.1 ในเครื่อง | No issues / tests ผ่าน — ขั้นติดตั้ง Flutter จาก archive + `sha256sum -c` เป็น **Proposed** (ยังไม่ได้ทดสอบการดาวน์โหลด 1 GB) |
| JUnit / Cobertura upload, MR widget, merge check | ต้องใช้ GitLab จริง | **Not verified on GitLab** |

หลักฐาน: [`../security-reports/pipeline/`](../security-reports/pipeline/)
