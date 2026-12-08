# Case 5 — GitLab CI Pipeline: Starter → เพิ่ม Job → MR Fail → แก้ → ผ่าน

**ทดสอบ / ทำอะไร** — สร้าง Pipeline ของ RMS จาก Starter ทีละขั้น (Test Reports, SonarQube, Security Scanning) เปิด MR ที่ทำให้ Pipeline
Fail แล้วแก้จนผ่าน — รวม Case 1–4 ไว้ใน Pipeline เดียว
**สถานะ:** Pipeline ออกแบบให้รันบน GitLab **Free** แต่ **ยังไม่ได้ทดสอบบน GitLab จริง** (ตรวจด้วย GitLab CI JSON Schema, `gitlab-ci-local`
และ Local Scripts เท่านั้น — ดู `pipelines/README.md`)

**ไฟล์**

- `training/module-07/pipelines/gitlab-ci.starter.yml` — จุดเริ่ม (มี `CASE 5` และ `ลองทำ (Case 5, ขั้นที่ N)` ตรงที่ต้องเพิ่ม)
- `training/module-07/pipelines/gitlab-ci.reference.yml` — เฉลยทั้งไฟล์
- `training/module-07/workshop/patches/*.patch` — MR ที่ทำให้ Fail และ Patch แก้

**ต้องมี** — GitLab Project **ส่วนตัว** (Free ก็พอ) + Runner แบบ Docker Executor (รองรับ `services:`) · ถ้าไม่มี ใช้ Local Fallback ด้านล่าง ·
ห้ามแก้ Settings / Secrets / Protected Branches / Merge Policies ของ Project จริงของทีม

**รัน**

```bash
training/module-07/scripts/create-workshop-branch.sh     # branch workshop/m07-<user> + .gitlab-ci.yml (starter), ไม่ Push ให้
git push -u <remote ของ Project คุณ> workshop/m07-$(whoami)
# Local Fallback (ไม่มี Runner):
npx gitlab-ci-local --list          # ใช้ .gitlab-ci.yml เดียวกัน
npx gitlab-ci-local api:unit
training/module-07/scripts/run-local-pipeline.sh          # ทุก Job ของ Reference + สรุปผล (ไม่ใช่ GitLab Pipeline)
```

## ลองทำ (ขั้นที่ 1–8)

1. **เพิ่ม / ปรับ CI Job** — ทำตาม `ลองทำ (Case 5, ขั้นที่ 1)` ใน `.gitlab-ci.yml`: ให้ `api:unit` มี `coverage:` Regex (`Lines : xx%`),
   `artifacts:reports:junit` และ `coverage_report` (Cobertura) แล้วเพิ่ม `web:test` (`npm run test:cov` ใน `apps/web`)
2. **รัน Lint และ Test ผ่าน GitLab CI** — Push แล้วเปิด Build → Pipelines: Stage `lint` / `test`, แท็บ **Tests**, Coverage ของ Job
3. **Integrate SonarQube** — เพิ่ม `sonarqube` (`sonar-scanner -Dsonar.qualitygate.wait=true`) และตั้ง CI/CD Variables
   `SONAR_HOST_URL`, `SONAR_TOKEN` (Masked) ใน Project ของคุณ — ไม่มี SonarQube ให้ข้าม (`rules` ข้าม Job ให้เอง)
4. **เพิ่ม Security Scanning** — `api:security-regression` (`services: postgres`), `sast:semgrep`, `sca:trivy` (`needs: []`) แล้ว Push
   → **Pipeline Fail**: `sast:semgrep` (Case 1) และ `sca:trivy` (Case 3)
5. **MR ที่ไม่ผ่านเกณฑ์** — สร้าง Branch ใหม่แล้วเปิด MR เข้า Workshop Branch ของคุณ:

   ```bash
   git switch -c mr/request-detail-shortcut
   git apply training/module-07/workshop/patches/mr-a-request-detail-shortcut.patch
   git commit -am "perf(api): skip the extra permission lookup on request detail"
   ```

6. **ตรวจ Pipeline Failure และ Block Merge** — Job ไหน Fail และเป็นประเภทไหน (Test / Security Finding / Quality Gate) · เปิด
   Settings → Merge requests → Merge checks → **Pipelines must succeed** (มีใน Free) ใน Project ทดลอง แล้วดูปุ่ม Merge
7. **แก้ไขปัญหา** — คืน `findVisibleRequest()` (Case 4), Triage SAST (Case 1), Override `effect` (Case 3)
8. **รัน Pipeline ใหม่จนผ่าน** — ทุก Blocking Job เขียว → Merge ได้

## ผลที่ควรเห็น

| ขั้น | Blocking Job ที่ Fail | หลักฐาน (Cloud Sandbox 2026-12-03 — `gitlab-ci-local` / Local Scripts ไม่ใช่ GitLab) |
|---|---|---|
| Starter | — | `--list`: `api:lint`, `web:lint`, `api:unit` · `api:unit` PASS (7 passed) |
| 2 | — | Reference: `api:unit` 7 passed, Coverage จาก Regex 16.71% · `web:test` 12 passed, 28.62% |
| 4 | `sast:semgrep`, `sca:trivy` | `Findings: 1 (1 blocking)` ที่ `request-logger.middleware.ts:28` · `effect … HIGH` |
| 5 | + `api:security-regression` (+ `api:unit` บน branch รวม) | `[SEC-AUTHZ-02] expected 404 "Not Found", got 200 "OK"` · บน `training/m07` Lint / Unit ยังผ่าน; บน `training/modules-4-7-8` Unit Test `requests.service.visibility.spec.ts` (Module 4) Fail ด้วย |
| 3 (Gate ทดลอง Coverage < 80%) | `sonarqube` | `QUALITY GATE STATUS: FAILED` → `EXECUTION FAILURE` (exit 3) |
| 7–8 | — | `sast:semgrep` PASS (0 Findings), `sca:trivy` PASS, Security Regression 37 passed |

| คำ | เกิดเมื่อ | ผลต่อการ Merge |
|---|---|---|
| Job Failure | `script` จบด้วย Exit Code ≠ 0 | ถ้า `allow_failure: true` เป็นแค่ Warning (เช่น DAST) |
| Pipeline Failure | Job ที่ไม่ได้ `allow_failure` Fail → Job ใน Stage ถัดไปที่ไม่มี `needs` ถูก Skip | ไม่ Block เองอัตโนมัติ |
| Quality Gate Failure | เงื่อนไขใน SonarQube ไม่ผ่าน | เป็น Job Failure เมื่อใช้ `sonar.qualitygate.wait=true` |
| Merge Requirement | เปิด **Pipelines must succeed** | ปุ่ม Merge ถูก Block เมื่อ Pipeline ล่าสุดของ MR Fail |

**Definition of Done:** Pipeline ของ MR Passed โดยไม่มี Blocking Job ถูกเปลี่ยนเป็น `allow_failure` · ทุก Finding ถูกแก้หรือมีเหตุผล Triage /
Risk Acceptance ที่มีวันหมดอายุ · อธิบายได้ว่า Pipelines must succeed คือสิ่งที่ทำให้ Pipeline ที่ Fail Block Merge · ไม่มี Token ใน `.gitlab-ci.yml`

## เฉลย / คืนค่า

- เฉลยทั้งไฟล์: `training/module-07/pipelines/gitlab-ci.reference.yml` (คัดลอกทับ `.gitlab-ci.yml` ใน Workshop Branch)
  - `api:security-regression`: PostgreSQL Service แบบ `trust` (ใช้ครั้งเดียวทิ้ง) และสุ่ม `JWT_SECRET` / `SEED_DEMO_PASSWORD` ด้วย `/dev/urandom` ทุก Job
  - `sonarqube`: `needs` Coverage + ESLint Report, `rules` เมื่อมี `SONAR_HOST_URL` และ `SONAR_TOKEN` · Community Build วิเคราะห์ได้ Branch เดียว
    (Analysis ของ MR ทับผลของ Project หลัก)
  - `dast:zap-baseline`: Stage สุดท้าย รันเมื่อมี `DAST_TARGET_URL` ของ Training Environment ที่ได้รับอนุญาต และ `allow_failure: true`
- เฉลยขั้นที่ 7: `git revert` Commit ของ MR (หรือ `git apply -R …/mr-a-request-detail-shortcut.patch`),
  `git apply …/fix-sast-triage-false-positive.patch`, `git apply …/fix-sca-effect-override.patch` + `npm install` ใน `apps/api`
- คืนค่า: ลบ Workshop Branch ของคุณ (`git switch -` แล้ว `git branch -D workshop/m07-<user>`)

## Troubleshooting

| อาการ | วิธีแก้ |
|---|---|
| Job ค้าง `pending` / no runners | เปิด Shared Runner หรือใช้ Local Fallback |
| ไม่มี Job `sonarqube` / `dast:zap-baseline` | ยังไม่ได้ตั้ง `SONAR_*` / `DAST_TARGET_URL` — `rules` ตั้งใจข้าม |
| `Can't reach database server at postgres:5432` | ลืม `services:` / Alias ไม่ใช่ `postgres` / Runner ไม่ใช่ Docker Executor |
| `JWT_SECRET must be at least 32 characters` | ยังไม่ได้ export `JWT_SECRET` ก่อน Migrate / Test |
| ดาวน์โหลด `p/default` หรือ Trivy DB ไม่ได้ | `OFFLINE=1 scripts/run-sast.sh` · ใช้ Cache `.trivycache/` / `~/.cache/trivy` ที่ผู้สอนเตรียม |
| `web:build`: Failed to fetch Inter from Google Fonts | Runner ต้องเข้า fonts.googleapis.com ได้ (`next/font`) |
| Pipeline เกิด 2 อันต่อการ Push | `workflow:rules` ปิด Branch Pipeline เมื่อมี MR เปิดอยู่ — ตรวจว่าใช้ไฟล์ล่าสุด |
| `sonarqube`: Not authorized | Token ผิด / หมดอายุ — ขอใหม่จากผู้สอน (ห้าม Commit Token) |
| macOS / Windows | Script เป็น bash — Windows ใช้ WSL2 |
