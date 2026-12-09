# Module 7 — Instructor Guide (DevSecOps, 1 ชม. 30 นาที)

## ภาพรวมเวลา

| เวลา | Section | ทำอะไร | Demo / ไฟล์ |
|---|---|---|---|
| 0:00–0:10 | 7.1 Fundamentals | DevOps vs DevSecOps, Shift Left, automation, security ทุก phase ของ SDLC | Diagram "Traditional vs DevSecOps" (Doc) |
| 0:10–0:30 | 7.2 Security Scanning | SAST / DAST / SCA, CVE–CVSS–Severity, triage + remediation | `semgrep`, `trivy`, ZAP report (`security-reports/`) |
| 0:30–0:40 | 7.3 Security Regression | จาก finding → test case → verify fix → กันไม่ให้กลับมา | `apps/api/test/security/`, `run-security-regression.sh`, MR patch A |
| 0:40–1:00 | 7.4 GitLab CI | stage / job / runner, artifacts + reports, SonarQube + scanners, merge requirements | `pipelines/gitlab-ci.reference.yml`, pipeline diagram |
| 1:00–1:30 | 7.5 Workshop | ผู้เรียนต่อ pipeline เอง → MR fail → แก้ → ผ่าน | `5_case_gitlab_ci_pipeline.md` (ใช้ Case 1–4 ประกอบ) |

**Hands-on Cases ของผู้เรียน** (ทำเองได้หลังเลิกเรียน — แต่ละไฟล์มี วิธีรัน / ลองทำ / ผลที่ควรเห็น / เฉลย; Case 1–3 มีวิธีติดตั้งเครื่องมือด้วย):

| Case | ใช้ใน Section | ไฟล์ที่ผู้เรียนแก้ (มีคอมเมนต์ `ลองทำ`) |
|---|---|---|
| [`1_case_sast_semgrep.md`](1_case_sast_semgrep.md) | 7.2 | `apps/api/src/common/middleware/request-logger.middleware.ts` |
| [`2_case_dast_zap_baseline.md`](2_case_dast_zap_baseline.md) | 7.2 | `apps/web/src/features/auth/components/login-form.tsx` (+ `security/zap/baseline-rules.tsv`) |
| [`3_case_sca_trivy.md`](3_case_sca_trivy.md) | 7.2 | `apps/api/package.json` (+ `security/trivy/trivyignore.example.yaml`) |
| [`4_case_security_regression_test.md`](4_case_security_regression_test.md) | 7.3 | `apps/api/src/requests/requests.service.ts`, `apps/api/test/security/access-control.e2e-spec.ts` |
| [`5_case_gitlab_ci_pipeline.md`](5_case_gitlab_ci_pipeline.md) | 7.4–7.5 | `pipelines/gitlab-ci.starter.yml` → `.gitlab-ci.yml` |

ถ้าเวลาไม่พอ: ตัด Supplementary (container scan, API scan ของ ZAP, trivyignore) และให้ทำขั้นที่ 3 ของ Case 5 (SonarQube) เป็น demo ของผู้สอน

## เตรียมก่อนวันสอน (Prerequisites)

**GitLab**

- [ ] GitLab project สำหรับ demo (Free ก็พอ) + Runner แบบ **Docker executor** ที่รองรับ `services:` — ทดสอบด้วย `gitlab-ci.reference.yml` หนึ่งรอบ
      (**ยังไม่เคยรันบน GitLab จริง** — pipeline ถูกตรวจด้วย schema + gitlab-ci-local + local scripts เท่านั้น)
- [ ] ผู้เรียนแต่ละคนมี project ส่วนตัว (fork / import) สำหรับเปิด MR และเปิด *Pipelines must succeed* เอง — **ไม่ใช้ project จริงของทีม**
- [ ] CI/CD variables ของ demo project: `SONAR_HOST_URL`, `SONAR_TOKEN` (Masked), `DAST_TARGET_URL` (ถ้าจะ demo DAST ใน CI)
- [ ] ถ้า GitLab.com shared runner เข้าถึง SonarQube / training stack ในห้องไม่ได้ → ใช้ self-managed runner ในเครือข่ายห้องเรียน หรือ Local fallback

**เครื่องผู้สอน / ห้องเรียน**

- [ ] `docker compose up -d --build` + seed (README หลัก) — web :3000, api :4000 สำหรับ DAST และ demo
- [ ] ติดตั้ง `semgrep` และ `trivy` (วิธีติดตั้งอยู่ในหัวข้อ 1 ของ Case 1 และ Case 3) — หรือใช้ Docker images ด้านล่างผ่าน `run-sast.sh` / `run-sca.sh`
- [ ] Pre-pull images (ขนาดโดยประมาณ): `node:24-alpine` (244 MB), `postgres:18-alpine` (434 MB), `semgrep/semgrep:1.187.0` (1.6 GB),
      `aquasec/trivy:0.77.0` (276 MB) + Trivy DB (~1.8 GB หลังแตกไฟล์ ใน `~/.cache/trivy`), `zaproxy/zap-stable:2.17.1` (3.5 GB),
      `sonarsource/sonar-scanner-cli:12.5` (1.4 GB)
- [ ] Network ที่ต้องเปิด: registry.npmjs.org, semgrep.dev (`p/default` — ไม่มีให้ใช้ `OFFLINE=1`), mirror.gcr.io (Trivy DB),
      fonts.googleapis.com (`next build` ใช้ `next/font/google` — **build ไม่ผ่านถ้า offline**), Docker Hub
- [ ] SonarQube จาก Module 4 รันอยู่ และมี analysis token สำหรับผู้เรียน
- [ ] รัน `training/module-07/scripts/run-local-pipeline.sh` หนึ่งรอบ — ผลที่คาด: ทุก job ผ่าน ยกเว้น `sast:semgrep` และ `sca:trivy` (finding จริง)
- [ ] ตรวจว่า finding ยังเหมือนเดิม: scanner DB อัปเดตตลอด — ถ้า `effect` CVE หายไป (เช่น Prisma ออก version ใหม่) ให้เล่าจากผลที่เก็บไว้ใน
      `security-reports/` และใช้ MR scenario A เป็นตัวหลักของขั้นที่ 5 (Case 5)

## 7.1 DevSecOps Fundamentals (10 นาที)

- เปิด diagram Traditional vs DevSecOps — ชี้ว่า RMS มี "จุดตรวจ" ทุก phase แล้วจาก Module ก่อนหน้า: threat model (M5), secure coding (M6),
  code review + SonarQube (M4), test (M1–3) — Module 7 คือการ **automate** และ **บังคับใช้** สิ่งเหล่านั้นใน pipeline
- คำถามเปิด: "ถ้าพบ IDOR ตอน pen test ก่อน go-live กับตอน MR ต่างกันอย่างไร?" (คนเขียนยังจำ context ได้, แก้ใน MR เดียว)
- อย่าลงรายละเอียดเครื่องมือ — 7.2 ทำต่อ

## 7.2 Security Scanning (20 นาที)

Demo (เตรียม output ไว้ก่อน ถ้า network ช้า: `security-reports/`):

```bash
semgrep scan --config p/default --config training/module-07/security/semgrep/rms-rules.yml --error apps   # 1 finding (exit 1)
trivy fs --scanners vuln --severity HIGH,CRITICAL --exit-code 1 .                                      # effect HIGH (exit 1)
docker run --rm -v "$PWD/training/module-07/security/zap:/zap/wrk" zaproxy/zap-stable:2.17.1 \
  zap-baseline.py -t http://host.docker.internal:3000 -c baseline-rules.tsv -I -r zap-report.html   # ~1 นาที, คาดว่า FAIL 1 (10024 รหัสผ่านใน URL)
# ไม่ได้ติดตั้ง semgrep / trivy หรือใช้ Linux: scripts/run-sast.sh, run-sca.sh, run-dast.sh (สแกนแบบเดียวกันใน Docker)
open training/module-07/security-reports/dast/zap-web.html
```

ประเด็นสอน:

1. **SAST finding = false positive จริงของ RMS** — `request.headers[REQUEST_ID_HEADER]` key เป็นค่าคงที่; Semgrep เองให้ confidence LOW
   → triage ด้วยการอ่านโค้ด ไม่ใช่เชื่อเครื่องมือ 100%
2. **SCA finding = true positive แต่ risk ต่ำใน context** — อ่าน CVSS vector ทีละช่อง (ตารางใน `security-reports/README.md`) แล้วถามว่า
   "attack vector ของ RMS ไปถึง `Schema.TemplateLiteral` ไหม?" → ไม่ (ใช้ใน Prisma CLI) แต่ยังแก้ เพราะแก้ง่ายและอยู่ใน runtime image
3. **DAST finding** — CSP ไม่ได้ตั้งใน Next.js (Medium) และ login form ไม่มี `method="post"` (spider ส่ง password ผ่าน URL) — ให้ผู้เรียนเห็นว่า
   DAST เจอสิ่งที่ SAST / SCA มองไม่เห็น (header, พฤติกรรมตอน runtime)
4. False positive / false negative: SAST มี FP ได้ (ข้อ 1), DAST แบบ unauthenticated ไม่เห็นหน้าหลัง login (FN) — แก้ด้วย authenticated scan (Supplementary)

## 7.3 Security Regression Testing (10 นาที)

1. เปิด `apps/api/test/security/README.md` — ตาราง ID ↔ behaviour ↔ source of truth
2. ชี้ status code ที่ **ตรวจจาก source จริง**: ไม่มี token 401 (`JwtAuthGuard`), role ผิด 403 (`RolesGuard` ทำงานก่อน service),
   คำร้องของคนอื่น **404** (`findVisibleRequest` — ไม่ใช่ 403), review ซ้ำ **409** (`decideReview` + `UPDATE … WHERE status='PENDING'`),
   input ผิด 400 (ValidationPipe / ParseIdPipe), body > 50kb 413
3. Demo "verify the fix": apply MR patch A แล้วรัน

   ```bash
   git apply training/module-07/workshop/patches/mr-a-request-detail-shortcut.patch
   (cd apps/api && npm run lint && npm test)               # ผ่านทั้งหมด!
   TESTS=test/security training/module-07/scripts/run-security-regression.sh   # SEC-AUTHZ-02: expected 404, got 200
   git apply -R training/module-07/workshop/patches/mr-a-request-detail-shortcut.patch
   ```

4. ถ้าต้องการเชื่อมช่องโหว่จาก Module 6 ภายหลัง: เพิ่มไฟล์ `test/security/m06-*.e2e-spec.ts` ได้โดยไม่แก้ไฟล์เดิม (ดู README ของ suite)

## 7.4 GitLab CI Pipeline (20 นาที)

- เปิด pipeline diagram แล้วไล่ `gitlab-ci.reference.yml`: template `.api`/`.web` (image, cache, before_script) → lint → test (services, artifacts reports)
  → sonarqube (`needs`, `rules`, qualitygate.wait) → security (`needs: []`) → build → dast (`rules`, `allow_failure`)
- อธิบายเฉพาะ keyword ที่ใช้ใน Workshop (ตารางใน Doc) — `extends` / `workflow:rules` / `interruptible` ให้รู้ว่ามีไว้ทำอะไรพอ
- ตาราง Job failure / Pipeline failure / Quality Gate failure / Merge requirement — ย้ำ: **pipeline fail ไม่ block merge เองอัตโนมัติ**
  ต้องเปิด *Pipelines must succeed* (มีใน Free) และ required approvals เป็น Premium
- GitLab Free: ไม่มี Security tab / MR security widget / Dependency Scanning / GitLab DAST → pipeline นี้ใช้ "job fail + artifact report" แทน

## 7.5 Workshop (30 นาที)

- 0–3 นาที: ทุกคนรัน `create-workshop-branch.sh` และ push — ระหว่างรอ runner อธิบายขั้นที่ 1 ของ Case 5
- เดินดูว่าใครติด runner → ให้เปลี่ยนเป็น Local fallback ทันที (`run-local-pipeline.sh` หรือ `npx gitlab-ci-local`) อย่ารอ
- Pipeline แต่ละรอบใช้ ~3–6 นาที (ขึ้นกับ runner และ cache) — ให้ push ครั้งเดียวหลังทำขั้นที่ 1+4 ถ้าเวลาน้อย
- ขั้นที่ 6: ถามทีละคนว่า job ไหน fail เพราะอะไร (test / finding / gate) — นี่คือ learning objective หลัก
- ขั้นที่ 7: ไม่ยอมรับ "ลบ job" หรือ "`allow_failure: true` ให้ SAST/SCA" เป็นการแก้

## Known Issues / สิ่งที่ต้องรู้

| เรื่อง | รายละเอียด |
|---|---|
| Pipeline ยังไม่เคยรันบน GitLab จริง | ตรวจด้วย schema + gitlab-ci-local + scripts เท่านั้น — ทดสอบบน GitLab ของห้องเรียนก่อนวันสอน |
| Base app ทำให้ SAST / SCA fail | ตั้งใจเก็บไว้เป็นโจทย์ Workshop — fix อยู่ใน `workshop/patches/fix-*.patch` (เสนอให้ merge เข้า main หลังจบคอร์ส) |
| Finding เปลี่ยนตามเวลา | Semgrep registry และ Trivy DB อัปเดตตลอด — pin version ของ image แล้ว แต่ rules / DB ไม่ pin |
| Community Build | ไม่มี branch / MR analysis: analysis ของ MR ทับผลของ project หลัก — ใช้ project แยกต่อผู้เรียน หรือรัน sonar เฉพาะ default branch |
| Race test | `[SEC-WF-01]` แบบ concurrent จับ guard ที่หายไปได้ไม่ทุกครั้ง (3/5 รอบที่ลอง) — จึงมี test แบบ deterministic คู่กัน |
| ZAP baseline ไม่ login | เห็นเฉพาะหน้า public (`/login`) — authenticated scan เป็น Supplementary |
| `next build` ต้องใช้ internet | `next/font/google` ดาวน์โหลด font ตอน build |
| Flutter image | ไม่มี `ghcr.io/cirruslabs/flutter:3.50.1` (2026-12-03: `stable` = 3.44.0) — job mobile จึงติดตั้งจาก archive + ตรวจ SHA-256 (**Proposed**) |
| Windows | ใช้ WSL2 สำหรับ scripts; Docker Desktop ใช้ `host.docker.internal` (run-dast.sh เปลี่ยนให้) |

## Safety

- DAST เฉพาะ local training stack / `DAST_TARGET_URL` ที่ผู้สอนกำหนด — `run-dast.sh` ปฏิเสธ target อื่น; ใช้ baseline (passive) ในห้องเรียน
- ไม่ commit token / password — CI/CD variables (Masked) เท่านั้น; ค่าใน `.env.example` ใช้ได้เฉพาะ local
- ไม่สร้าง / เปลี่ยน settings, secrets, protected branches, merge policies ของ GitLab project จริงระหว่างสอน — demo ใน project ฝึกเท่านั้น
