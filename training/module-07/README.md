# Module 7 — DevSecOps (1 ชม. 30 นาที)

ใช้ Request Management System (RMS) เป็นตัวอย่างหลัก: นำ Test (Module 1–3), Code Quality (Module 4) และ Application Security
(Module 5–6) มาต่อเป็น **GitLab CI pipeline** ที่ตรวจ Quality + Security ทุกครั้งที่เปิด Merge Request

> ไฟล์ทั้งหมดอยู่บน training branch (`training/m07`) — ไม่ได้อยู่บน main · ทุก scan / DAST ทำกับ **local training stack เท่านั้น**

## Learning Objectives

- เข้าใจ DevSecOps และ Shift Left Security
- แยกความแตกต่างระหว่าง SAST, DAST และ SCA
- สามารถอ่านและวิเคราะห์ Security Findings
- สามารถเขียน Security Regression Test
- สามารถสร้าง GitLab CI Pipeline ที่ตรวจสอบ Quality และ Security
- สามารถตั้งเงื่อนไข Block Merge เมื่อไม่ผ่านเงื่อนไขที่กำหนด

| Section | เวลา | สิ่งที่ใช้ใน repo |
|---|---|---|
| 7.1 DevSecOps Fundamentals | 10 นาที | — (เนื้อหาใน Doc) |
| 7.2 Security Scanning | 20 นาที | `security/`, `scripts/run-{sast,sca,dast}.sh`, [`security-reports/`](security-reports/README.md) |
| 7.3 Security Regression Testing | 10 นาที | [`apps/api/test/security/`](../../apps/api/test/security/README.md), `scripts/run-security-regression.sh` |
| 7.4 GitLab CI Pipeline | 20 นาที | [`pipelines/`](pipelines/README.md) |
| 7.5 DevSecOps Workshop | 30 นาที | [`workshop.md`](workshop.md), `workshop/patches/`, [`solutions.md`](solutions.md) |

ผู้สอน: [`instructor-guide.md`](instructor-guide.md)

## โครงสร้าง

```text
training/module-07/
├── README.md · instructor-guide.md · workshop.md · solutions.md
├── pipelines/        gitlab-ci.starter.yml · gitlab-ci.reference.yml · README.md (GitLab Free, verification)
├── security/
│   ├── semgrep/      rms-rules.yml (5 custom rules) + rms-rules.ts/.tsx (semgrep --test fixtures, training only)
│   ├── zap/          baseline-rules.tsv (FAIL / WARN / IGNORE policy ของ ZAP baseline)
│   └── trivy/        trivyignore.example.yaml (risk acceptance แบบมีวันหมดอายุ — ตัวอย่าง)
├── scripts/          run-sast.sh · run-sca.sh · run-dast.sh · run-security-regression.sh · run-local-pipeline.sh
│                     create-workshop-branch.sh
├── workshop/patches/ mr-a-request-detail-shortcut.patch (MR ที่ทำให้ test fail)
│                     fix-sast-triage-false-positive.patch · fix-sca-effect-override.patch
└── security-reports/ ผลสแกนจริง (SAST, SCA, DAST, container, regression, pipeline) + README (triage)
apps/api/test/security/   Security regression suite (33 tests) — เพิ่มใน base app เป็น test จริง
```

## เครื่องมือที่เลือก (หนึ่งตัวต่อประเภท)

| ประเภท | เครื่องมือหลัก | ทำไม | ทางเลือกที่พิจารณา |
|---|---|---|---|
| SAST | **Semgrep CE** 1.187.0 (`semgrep/semgrep`) | รองรับ TypeScript / React / Node, รัน local ได้ด้วย Docker, เป็น job ธรรมดาใน GitLab CI, LGPL ฟรี, เขียน custom rule ได้ (offline fallback) | GitLab SAST template — ใช้ analyzer ที่อิง Semgrep เหมือนกันและมีใน Free แต่ Free ได้แค่ JSON artifact และรันนอก GitLab ไม่สะดวก |
| SCA | **Trivy** 0.77.0 (`aquasec/trivy`) | ตัวเดียวสแกนได้ทั้ง `package-lock.json` (api, web) และ `pubspec.lock` (Flutter) + container image, `--exit-code` ใช้เป็น gate ได้, Apache-2.0 | `npm audit` — ง่ายแต่เห็นแค่ npm ทีละ app (ใช้เทียบผลได้: API = 3 high จาก advisory เดียวกัน, Web = 0) · GitLab Dependency Scanning = Ultimate |
| DAST | **OWASP ZAP** 2.17.1 `zap-baseline.py` | passive scan ปลอดภัยพอสำหรับ training stack, report HTML/JSON, กำหนด policy FAIL/WARN/IGNORE ได้, Apache-2.0 | GitLab DAST = Ultimate |
| Quality Gate | SonarQube Community Build (จาก Module 4) | `sonar.qualitygate.wait=true` ทำให้ job fail เมื่อ Quality Gate fail | — |

## คำสั่งที่ใช้บ่อย (local — ไม่ต้องมี GitLab)

```bash
training/module-07/scripts/run-security-regression.sh   # 7.3 — test/security + smoke กับ PostgreSQL ชั่วคราว
training/module-07/scripts/run-sast.sh                  # 7.2 — Semgrep (OFFLINE=1 = ใช้เฉพาะ RMS rules)
training/module-07/scripts/run-sca.sh                   # 7.2 — Trivy, fail เมื่อพบ HIGH/CRITICAL
training/module-07/scripts/run-dast.sh                  # 7.2 — ZAP baseline กับ http://localhost:3000 เท่านั้น
training/module-07/scripts/run-local-pipeline.sh        # 7.5 — fallback: ทุก job ของ reference pipeline + สรุปผล
cd apps/api && npm run test:security                    # ถ้ามี DATABASE_URL (migrate + seed แล้ว) อยู่แล้ว
```

Windows: รัน script ใน WSL2 หรือ Git Bash · macOS / Windows (Docker Desktop): `run-dast.sh` เปลี่ยน `localhost` เป็น `host.docker.internal` ให้เอง

## สถานะ (Verified / Proposed / Blocked)

| รายการ | สถานะ | หลักฐาน |
|---|---|---|
| Security regression suite 33 tests + test เดิมทั้งหมดผ่าน (unit 7, e2e 37) | **Verified** | `security-reports/regression/` |
| Test จับ IDOR / mass assignment / review guard ได้จริง (mutation check) | **Verified** | `security-reports/README.md` |
| Semgrep / Trivy / ZAP baseline ผลจริง + triage | **Verified** | `security-reports/` |
| YAML ผ่าน GitLab CI schema, jobs ผ่าน gitlab-ci-local (ยกเว้นที่ระบุ) | **Verified (local)** | `security-reports/pipeline/` |
| Pipeline บน GitLab จริง, JUnit/coverage ใน MR, "Pipelines must succeed" block merge | **Not verified on GitLab** (Proposed) | ไม่มี GitLab instance |
| ติดตั้ง Flutter 3.50.1 จาก archive ใน job `.flutter` | **Proposed** | คำสั่ง flutter analyze/test ตรวจด้วย SDK ในเครื่องแล้ว |
| Fix CSP / login form `method="post"` | **Proposed** | ดู security-reports |

## เชื่อมกับ Module อื่น

- Module 1–3: unit / component / E2E test ที่ pipeline รัน (`api:unit`, `web:test`, `mobile:test`) — ไม่สอนซ้ำ
- Module 4: SonarQube, Quality Profile / Quality Gate, MR template — 7.4 ใช้ต่อเฉพาะการ integrate เข้า CI
- Module 5–6: threat model และ secure controls ของ RMS — 7.3 เปลี่ยน control เหล่านั้นเป็น test ที่รันทุก MR;
  ช่องโหว่จาก Module 6 ต่อเข้ามาได้ตาม "Hook for Module 6 findings" ใน `apps/api/test/security/README.md`
