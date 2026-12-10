# Module 7 — GitLab CI Pipelines

> **ยังไม่เคยรันบน GitLab จริง** — ตรวจได้เท่าที่ทำได้โดยไม่มี GitLab (ตาราง "ตรวจแล้ว" ด้านล่าง)
> ผลจาก gitlab-ci-local / local scripts **ไม่ใช่** ผลของ GitLab Pipeline

| ไฟล์ | ใช้เมื่อ |
|---|---|
| [`gitlab-ci.yml`](gitlab-ci.yml) | Lab ของ [Case 4](../4_case_gitlab_ci_pipeline.md) — Semgrep + Trivy (คำสั่งเดียวกับ Case 1 และ 3) |
| [`gitlab-ci.full.yml`](gitlab-ci.full.yml) | แนะนำสำหรับใช้จริง — lint, typecheck, test, SonarQube, Semgrep, Trivy (คุมทั้ง Quality และ Security แต่ใช้เวลานานกว่า) |

ใช้งาน: คัดลอกไปเป็น `.gitlab-ci.yml` ที่โฟลเดอร์บนสุด **ใน Branch ของ Demo** (ขั้นตอนใน Case 4)
— Repository นี้ตั้งใจไม่มี `.gitlab-ci.yml` ที่โฟลเดอร์บนสุด

## Pipeline

```text
gitlab-ci.yml (Lab)          gitlab-ci.full.yml (แนะนำ)

security                     check ─────────────────► quality ───► security
  semgrep                      api (lint, typecheck,    sonarqube     semgrep  (needs: [] → เริ่มทันที)
  trivy                        web  test + coverage)                  trivy
```

- `gitlab-ci.yml` ไม่ต้องตั้ง CI/CD Variables และไม่มี Secret ในไฟล์
- `gitlab-ci.full.yml`: Job `sonarqube` ถูกสร้างเมื่อตั้ง CI/CD Variables `SONAR_HOST_URL` และ `SONAR_TOKEN` (Masked) แล้วเท่านั้น
  และ Runner ต้องเข้าถึง SonarQube ได้
- ZAP (Case 2) ไม่อยู่ในทั้ง 2 ไฟล์ เพราะต้องมีเว็บ RMS รันอยู่ให้ Runner ยิง และต้องสแกนเฉพาะระบบที่ได้รับอนุญาต

## Runner ที่ต้องมี

- Docker executor (รองรับ `image:`) — Runner ของ GitLab.com หรือ Runner บนเครื่องผู้สอน
- Disk สำหรับ Image: semgrep ~1.6 GB, trivy ~276 MB + Trivy DB (แบบเต็มเพิ่ม `node:24-alpine`, `sonarsource/sonar-scanner-cli:12.5`)
- Network ออกไปที่: semgrep.dev (ruleset `p/default`), mirror.gcr.io (Trivy DB) · แบบเต็มเพิ่ม registry.npmjs.org และ SonarQube ของทีม

## GitLab Free — อะไรใช้ได้ (ตรวจจาก docs.gitlab.com, 2026-12-03)

| Feature | Free | หมายเหตุ |
|---|---|---|
| SAST template (`Jobs/SAST.gitlab-ci.yml`, Semgrep-based analyzer) | ✓ | Free/Premium: scan + **ดาวน์โหลด JSON report** — MR widget / Security tab / Vulnerability Management = Ultimate |
| Container Scanning (Trivy) | ✓ | JSON report artifact — แสดงใน MR / Security tab = Ultimate |
| Dependency Scanning | ✗ | Ultimate |
| DAST (browser-based / API security) | ✗ | Ultimate |
| **Pipelines must succeed** (Settings → Merge requests → Merge checks) | ✓ | ปิดอยู่จนกว่าจะเปิด — Pipeline ที่ไม่ผ่านจะ Block Merge เมื่อเปิดเท่านั้น |
| Merge request approvals | ✓ (optional) | **Required** approval rules = Premium/Ultimate |
| Security policies (scan execution / merge request approval policies) | ✗ | Ultimate |

เพราะ Free ไม่มี Security tab: Pipeline นี้จึงให้ **Job ไม่ผ่าน** เป็นตัวบอก และดูรายละเอียดจาก Log ของ Job

## ตรวจแล้ว (ไม่มี GitLab จริง)

| ตรวจอะไร | วิธี | ผล |
|---|---|---|
| YAML + Schema | `check-jsonschema --schemafile ci.json` (Schema จาก gitlab.com `master`, 2026-12-10) | `gitlab-ci.yml` ✓, `gitlab-ci.full.yml` ✓ |
| Jobs / stages / needs | `gitlab-ci-local --list` (4.76.1, 2026-12-10) | Lab: `semgrep`, `trivy` · แบบเต็ม: `api`, `web`, `semgrep`, `trivy` และ `sonarqube` เมื่อใส่ `SONAR_HOST_URL` / `SONAR_TOKEN` |
| คำสั่งใน `script` | เป็นคำสั่งเดียวกับ Case 1 และ Case 3 | ตามผลใน Case 1 และ 3: `semgrep` เจอ 1 จุด, `trivy` เจอ `effect` HIGH → หลังใส่ Patch เฉลยผ่านทั้งคู่ |
| รันบน GitLab, หน้า MR, Merge check | ต้องใช้ GitLab จริง | **ยังไม่ได้ทดสอบ** |
| Job `api`, `web`, `sonarqube` ของแบบเต็ม | ต้องใช้ GitLab จริง | **ยังไม่ได้ทดสอบ** |

ผลเก่าก่อนปรับไฟล์ (รอบ 2026-12-03): [`../security-reports/pipeline/`](../security-reports/pipeline/)
