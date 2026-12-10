# Module 7 — Instructor Guide (DevSecOps, 1 ชม. 30 นาที)

## ภาพรวมเวลา

| เวลา | Section | ทำอะไร | Demo / ไฟล์ |
|---|---|---|---|
| 0:00–0:10 | 7.1 Fundamentals | DevOps vs DevSecOps, Shift Left, automation, security ทุก phase ของ SDLC | Diagram "Traditional vs DevSecOps" (Doc) |
| 0:10–0:35 | 7.2 Security Scanning | SAST / DAST / SCA, CVE–CVSS–Severity, triage + remediation | `semgrep`, ZAP, `trivy` (Case 1–3) |
| 0:35–0:55 | 7.3 GitLab CI | stage / job / runner, artifacts + reports, security scan ใน pipeline, merge requirements | `pipelines/gitlab-ci.reference.yml`, pipeline diagram |
| 0:55–1:30 | 7.4 Workshop (ผู้สอน Demo) | pipeline ไม่ผ่าน → Merge ถูก Block → แก้ → ผ่าน | `4_case_gitlab_ci_pipeline.md` (ใช้ Case 1 และ 3 ประกอบ) |

**Hands-on Cases ของผู้เรียน** (ทำเองได้หลังเลิกเรียน — แต่ละไฟล์มี วิธีรัน / ลองทำ / ผลที่ควรเห็น / เฉลย; Case 1–3 มีวิธีติดตั้งเครื่องมือด้วย):

| Case | ใช้ใน Section | ไฟล์ที่ผู้เรียนแก้ (มีคอมเมนต์ `ลองทำ`) |
|---|---|---|
| [`1_case_sast_semgrep.md`](1_case_sast_semgrep.md) | 7.2 | `apps/api/src/common/middleware/request-logger.middleware.ts` |
| [`2_case_dast_zap_baseline.md`](2_case_dast_zap_baseline.md) | 7.2 | `apps/web/src/features/auth/components/login-form.tsx` (+ `security/zap/baseline-rules.tsv`) |
| [`3_case_sca_trivy.md`](3_case_sca_trivy.md) | 7.2 | `apps/api/package.json` (+ `security/trivy/trivyignore.example.yaml`) |
| [`4_case_gitlab_ci_pipeline.md`](4_case_gitlab_ci_pipeline.md) | 7.3–7.4 (ผู้สอน Demo) | `pipelines/gitlab-ci.starter.yml` → `.gitlab-ci.yml` |

ถ้าเวลาไม่พอ: ข้าม Case 3 ทางเลือก B (trivyignore) และใน Case 4 ข้ามขั้นที่ 1 (Test Report) ไปขั้นที่ 2 (Security Scan) ได้เลย

## เตรียมก่อนวันสอน (Prerequisites)

**GitLab**

- [ ] GitLab project ของผู้สอน (Free ก็พอ) + Runner แบบ **Docker executor** — รัน `gitlab-ci.reference.yml` หนึ่งรอบก่อนวันสอน
      (**ยังไม่เคยรันบน GitLab จริง** — pipeline ถูกตรวจด้วย schema + gitlab-ci-local + local scripts เท่านั้น)
- [ ] Runner ของ GitLab.com: บัญชีอาจต้องยืนยันตัวตนก่อน และ Free มีโควต้านาทีต่อเดือน — หรือติดตั้ง Runner บนเครื่องผู้สอน (ไม่นับโควต้า)
- [ ] ผู้เรียนดู Demo ไม่ต้องมี GitLab project เอง — **ไม่ใช้ project จริงของทีม**

**เครื่องผู้สอน / ห้องเรียน**

- [ ] `docker compose up -d --build` + seed (README หลัก) — web :3000, api :4000 สำหรับ DAST และ demo
- [ ] ติดตั้ง `semgrep` และ `trivy` (วิธีติดตั้งอยู่ในหัวข้อ 1 ของ Case 1 และ Case 3) — หรือใช้ Docker images ด้านล่างผ่าน `run-sast.sh` / `run-sca.sh`
- [ ] Pre-pull images (ขนาดโดยประมาณ): `node:24-alpine` (244 MB), `postgres:18-alpine` (434 MB), `semgrep/semgrep:1.187.0` (1.6 GB),
      `aquasec/trivy:0.77.0` (276 MB) + Trivy DB (~1.8 GB หลังแตกไฟล์ ใน `~/.cache/trivy`), `zaproxy/zap-stable:2.17.1` (3.5 GB)
- [ ] Network ที่ต้องเปิด: registry.npmjs.org, semgrep.dev (`p/default` — ไม่มีให้ใช้ `OFFLINE=1`), mirror.gcr.io (Trivy DB),
      fonts.googleapis.com (`next build` ใช้ `next/font/google` — **build ไม่ผ่านถ้า offline**), Docker Hub
- [ ] รัน `training/module-07/scripts/run-local-pipeline.sh` หนึ่งรอบ — ผลที่คาด: ทุก job ผ่าน ยกเว้น `sast:semgrep` และ `sca:trivy` (finding จริง)
- [ ] ตรวจว่า finding ยังเหมือนเดิม: scanner DB อัปเดตตลอด — ถ้า `effect` CVE หายไป (เช่น Prisma ออก version ใหม่) ให้เล่าจากผลที่เก็บไว้ใน
      `security-reports/`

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
  zap-baseline.py -t http://host.docker.internal:3000 -c baseline-rules.tsv -I -r zap-report.html   # ~1 นาที, ไม่ผ่านที่ 10024 (รหัสผ่านใน URL) → แก้ฟอร์ม Login แล้วผ่าน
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

## 7.3 GitLab CI Pipeline (20 นาที)

- เปิด pipeline diagram แล้วไล่ `gitlab-ci.reference.yml`: template `.api`/`.web` (image, cache, before_script) → lint → test (artifacts reports)
  → security (`needs: []`) → build
- SonarQube (Module 4) และ ZAP (Case 2) ไม่ได้อยู่ใน pipeline นี้ เพราะ Runner ต้องเข้าถึง SonarQube ในห้องและเว็บ RMS ที่รันอยู่
- อธิบายเฉพาะ keyword ที่ใช้ใน Workshop (ตารางใน Doc) — `extends` / `workflow:rules` / `interruptible` ให้รู้ว่ามีไว้ทำอะไรพอ
- ตาราง Job failure / Pipeline failure / Merge requirement — ย้ำ: **pipeline fail ไม่ block merge เองอัตโนมัติ**
  ต้องเปิด *Pipelines must succeed* (มีใน Free) และ required approvals เป็น Premium
- GitLab Free: ไม่มี Security tab / MR security widget / Dependency Scanning / GitLab DAST → pipeline นี้ใช้ "job fail + artifact report" แทน

## 7.4 Workshop — ผู้สอน Demo (35 นาที)

- ทำตาม Case 4 ใน GitLab project ของผู้สอน ผู้เรียนดูตาม
- Pipeline แต่ละรอบใช้ ~3–6 นาที (ขึ้นกับ runner และ cache) — ระหว่างรออธิบายหน้าถัดไป ถ้าเวลาน้อยให้ทำขั้นที่ 1 และ 2 แล้ว Push ครั้งเดียว
- ขั้นที่ 2–3: ถามผู้เรียนว่า job ไหนไม่ผ่านเพราะอะไร และทำไมปุ่ม Merge ถูก Block — นี่คือ learning objective หลัก
- ขั้นที่ 4: ไม่ยอมรับ "ลบ job" หรือ "`allow_failure: true` ให้ SAST/SCA" เป็นการแก้
- Runner มีปัญหา: เปลี่ยนเป็น `run-local-pipeline.sh` ทันที อย่ารอ

## Known Issues / สิ่งที่ต้องรู้

| เรื่อง | รายละเอียด |
|---|---|
| Pipeline ยังไม่เคยรันบน GitLab จริง | ตรวจด้วย schema + gitlab-ci-local + scripts เท่านั้น — ทดสอบบน GitLab ของห้องเรียนก่อนวันสอน |
| Base app ทำให้ SAST / SCA fail | ตั้งใจเก็บไว้เป็นโจทย์ Workshop — fix อยู่ใน `workshop/patches/fix-*.patch` (เสนอให้ merge เข้า main หลังจบคอร์ส) |
| Finding เปลี่ยนตามเวลา | Semgrep registry และ Trivy DB อัปเดตตลอด — pin version ของ image แล้ว แต่ rules / DB ไม่ pin |
| ZAP baseline ไม่ login | เห็นเฉพาะหน้า public (`/login`) — authenticated scan เป็น Supplementary |
| `next build` ต้องใช้ internet | `next/font/google` ดาวน์โหลด font ตอน build |
| Windows | ใช้ WSL2 สำหรับ scripts; Docker Desktop ใช้ `host.docker.internal` (run-dast.sh เปลี่ยนให้) |

## Safety

- DAST เฉพาะ RMS ที่รันบนเครื่องตัวเอง — `run-dast.sh` ปฏิเสธ target อื่น; ใช้ baseline (passive) ในห้องเรียน
- ไม่ commit token / password; ค่าใน `.env.example` ใช้ได้เฉพาะ local
- ไม่สร้าง / เปลี่ยน settings, secrets, protected branches, merge policies ของ GitLab project จริงระหว่างสอน — demo ใน project ฝึกเท่านั้น
