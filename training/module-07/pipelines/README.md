# Module 7 — GitLab CI Pipelines

> **Not verified on a real GitLab instance.** ยังไม่ได้ทดสอบกับ GitLab / GitLab Runner จริง — ตรวจได้เท่าที่ทำได้โดยไม่มี GitLab
> (ตาราง "Verification" ด้านล่าง) ผลจาก gitlab-ci-local / local scripts **ไม่ใช่** ผลของ GitLab pipeline

| ไฟล์ | ใช้เมื่อ |
|---|---|
| [`gitlab-ci.starter.yml`](gitlab-ci.starter.yml) | จุดเริ่มของ [Case 4](../4_case_gitlab_ci_pipeline.md) — รันผ่าน (เขียว) ได้ทันที: lint + typecheck (API/Web) + API unit test พร้อม `ลองทำ (Case 4, ขั้นที่ N)` |
| [`gitlab-ci.reference.yml`](gitlab-ci.reference.yml) | เฉลย — lint, typecheck, unit + component test พร้อม coverage + JUnit report, SAST (Semgrep), SCA (Trivy), build |

ใช้งาน: คัดลอกไปเป็น `.gitlab-ci.yml` ที่ root **ใน workshop branch** (`../scripts/create-workshop-branch.sh`)
— repository นี้ตั้งใจไม่มี `.gitlab-ci.yml` ที่ root

## Pipeline (reference)

```text
lint ──────────► test ─────────────────────► security ─────────► build
api:lint          api:unit (JUnit+coverage)  sast:semgrep          api:build
api:typecheck     web:test (unit+component)  sca:trivy             web:build
web:lint                                     (needs: [] → เริ่มทันที)
web:typecheck
```

ไม่ต้องตั้ง CI/CD Variables และไม่มี secret ในไฟล์ — SonarQube (Module 4) และ ZAP (Case 2) ไม่ได้อยู่ใน pipeline นี้
เพราะ Runner ต้องเข้าถึง SonarQube ในห้องและเว็บ RMS ที่รันอยู่

## Runner ที่ต้องมี

- Docker executor (รองรับ `image:`) — Runner ของ GitLab.com หรือ Runner บนเครื่องผู้สอน
- Disk สำหรับ image: semgrep ~1.6 GB, trivy ~276 MB + Trivy DB
- Network ออกไปที่: registry.npmjs.org, semgrep.dev (ruleset `p/default`), mirror.gcr.io (Trivy DB), fonts.googleapis.com
  (`next/font` ตอน `web:build`)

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

เพราะ Free tier ไม่มี Security tab: pipeline นี้จึงให้ **job fail** เป็นตัวบอกว่าไม่ผ่าน และเก็บ report เป็น artifact ให้ดาวน์โหลด

## Keywords ที่ใช้ใน Workshop

`stages` · jobs · `script` · `image` · `cache` · `artifacts` (`reports:junit`, `reports:coverage_report`, `when: always`) ·
`needs` · `allow_failure` — นอกจากนี้มี `extends` (template), `workflow:rules` (กัน pipeline ซ้ำ branch + MR), `variables`,
`coverage`, `interruptible` ซึ่งอธิบายสั้น ๆ ใน comment

## Verification (ไม่มี GitLab จริง)

| ตรวจอะไร | วิธี | ผล |
|---|---|---|
| YAML syntax + schema | `check-jsonschema --schemafile ci.json` (schema จาก gitlab.com `master`, 2026-12-10) | starter ✓, reference ✓ (ไฟล์ที่ใส่ key ผิดถูกปฏิเสธ) |
| Jobs / stages / needs | `gitlab-ci-local --list` (4.76.1, 2026-12-10) | reference 10 jobs · starter 3 jobs |
| รัน job จริงใน image เดียวกัน | `gitlab-ci-local <job>` (Docker, 2026-12-03 ก่อนตัด SonarQube, DAST, Security Regression และ Mobile ออก) | ผ่าน: api/web lint + typecheck, api:unit, web:test (coverage regex อ่านค่า `Lines` ได้), api:build, web:build · **fail ตามที่คาด**: sast:semgrep (1 finding), sca:trivy (HIGH 1) → หลัง apply fix patches ผ่านทั้งคู่ |
| JUnit / Cobertura upload, MR widget, merge check | ต้องใช้ GitLab จริง | **Not verified on GitLab** |

หลักฐาน (รอบ 2026-12-03 ก่อนตัด job): [`../security-reports/pipeline/`](../security-reports/pipeline/)
