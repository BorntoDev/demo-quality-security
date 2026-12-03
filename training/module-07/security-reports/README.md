# Module 7 — Security Reports (ผลการสแกนจริง)

ผลทั้งหมดในโฟลเดอร์นี้มาจากการรัน **จริง** วันที่ **2026-12-03** ใน cloud sandbox ที่ใช้เตรียมคอร์ส
(Ubuntu 24.04, 2 vCPU / 7.7 GB แชร์กับงานอื่น) กับ RMS commit `d20ca9f` + ไฟล์ของ Module 7 บน branch `training/m07`
(training branch — **ไม่ใช่ main**) — ไม่ใช่ผลจากเครื่องของผู้สอน ตัวเลขในห้องเรียนอาจต่างได้ถ้า database ของ scanner อัปเดต

DAST สแกนเฉพาะ RMS local training stack (`http://localhost:3000`, `http://localhost:4000`) ด้วย ZAP **baseline**
(spider + passive rules — ไม่ส่ง attack payload)

| โฟลเดอร์ | เครื่องมือ (version) | คำสั่ง | ไฟล์ |
|---|---|---|---|
| `sast/` | Semgrep CE 1.187.0 — `p/default` (291 rules) + `security/semgrep/rms-rules.yml` (5 rules) | `scripts/run-sast.sh` | `semgrep.json`, `semgrep.txt`, `gl-sast-report.json` (GitLab SAST format) |
| `sca/` | Trivy 0.77.0 (DB `mirror.gcr.io/aquasec/trivy-db:2`) | `scripts/run-sca.sh` | `trivy-sca.json` (raw, minified), `trivy-sca.txt`, `trivy-sca.html` |
| `dast/` | OWASP ZAP 2.17.1 `zap-baseline.py` | `scripts/run-dast.sh` | `zap-web.{html,json}`, `zap-api.{html,json}`, `zap-web-with-rms-policy.json` |
| `container/` | Trivy 0.77.0 `trivy image` (Supplementary) | ดูในไฟล์ | `trivy-image-summary.txt` |
| `regression/` | Vitest 4.1.12 + supertest (security regression suite) | `scripts/run-security-regression.sh` | `junit-security.xml`, `mr-a-failure.txt` |
| `pipeline/` | gitlab-ci-local 4.76.1, `run-local-pipeline.sh`, SonarQube Community Build 26.11 | ดูในไฟล์ | `gitlab-ci-local-results.txt`, `local-run-base.txt`, `sonarqube-quality-gate-failed.txt` |
| `local/` | output ของ scripts เมื่อผู้เรียนรันเอง | — | git-ignored |

SARIF (`semgrep --sarif-output`) ไม่ได้เก็บไว้เพราะมีขนาด ~2 MB (รวม metadata ของทุก rule) — สร้างใหม่ได้ด้วยคำสั่งเดิม

## สรุป Findings และการ Triage

| # | ประเภท | Finding | Severity (เครื่องมือ) | Triage | Remediation | สถานะใน repo |
|---|---|---|---|---|---|---|
| 1 | SAST | `javascript.express.security.audit.remote-property-injection` ที่ `apps/api/src/common/middleware/request-logger.middleware.ts:26` (`request.headers[REQUEST_ID_HEADER] = requestId;`) | ERROR (blocking), confidence LOW | **False positive** — key คือค่าคงที่ `'x-request-id'` ไม่ใช่ input ของผู้ใช้ (บน training branch ปัจจุบันอยู่บรรทัด 28 เพราะมีคอมเมนต์ `CASE 1`) | ระบุเหตุผลแล้วใส่ `// nosemgrep: <rule-id>` บรรทัดก่อนหน้า → review ใน MR | ยังไม่แก้ใน `apps/` (ใช้ใน Workshop) — patch: `workshop/patches/fix-sast-triage-false-positive.patch` |
| 2 | SCA | `effect` 3.20.0 — **CVE-2026-121707** / GHSA-7589-6fvf-x4pw, ReDoS ใน `Schema.TemplateLiteral` (CWE-1333) | **HIGH**, CVSS v4.0 **8.7** `AV:N/AC:L/AT:N/PR:N/UI:N/VC:N/VI:N/VA:H/SC:N/SI:N/SA:N` | **True positive** (มี package จริง) แต่ exploitability ใน RMS ต่ำ: มาจาก `prisma` → `@prisma/config` (pin `effect` = 3.20.0) ใช้ตอน Prisma CLI (generate / migrate / seed) ไม่ได้ decode input ของผู้ใช้ | `overrides: { "effect": "3.22.1" }` ใน `apps/api/package.json` (ไม่ต้อง downgrade Prisma อย่างที่ `npm audit fix --force` เสนอ) — ทดสอบแล้ว: `npm audit` 0, typecheck ผ่าน, unit 7 + e2e 36 ผ่าน | ยังไม่แก้ใน `apps/` (ใช้ใน Workshop) — patch: `workshop/patches/fix-sca-effect-override.patch` |
| 3 | DAST (web) | ZAP 10038 **Content Security Policy (CSP) Header Not Set** ที่ `/`, `/login` (4 instances) | **Medium** (confidence High), CWE-693 | True positive — `next.config.ts` ตั้ง X-Frame-Options / nosniff / Referrer-Policy / Permissions-Policy แต่ยังไม่มี CSP | เพิ่ม CSP (Next.js แนะนำแบบ nonce ผ่าน middleware) แล้วสแกนซ้ำ — **Proposed**, ยังไม่ได้ทดลอง | Known issue — policy: WARN |
| 4 | DAST (web) | ZAP 10024 **Sensitive Information in URL** — spider ส่งฟอร์ม login เป็น `GET /login?email=…&password=ZAP` | Informational (confidence Medium), CWE-598 | True positive ระดับต่ำ — `<form>` ใน `login-form.tsx` ไม่มี `method="post"`: ถ้า submit ก่อน JavaScript hydrate เสร็จ browser จะส่ง password ทาง URL (ติด history / log) | เพิ่ม `method="post"` ให้ฟอร์ม — **Proposed** | Known issue — policy: WARN |
| 5 | DAST (api) | ZAP 10055 CSP: Failure to Define Directive with No Fallback / Wildcard Directive / `style-src 'unsafe-inline'` ที่ `/api/docs` (Swagger UI) | Medium (confidence High) | ค่า default ของ Helmet + Swagger UI — Swagger เป็น dev tool | ปิด Swagger นอก local (`SWAGGER_ENABLED=false`) หรือกำหนด CSP เฉพาะ `/api/docs` | Known issue — policy: WARN |
| 6 | DAST | 10096 Timestamp Disclosure (5, ใน `swagger-ui-standalone-preset.js`), 10109 Modern Web Application, 10111 Authentication Request Identified, 10019 Content-Type missing บน 307 redirect | Low / Informational | False positive / informational | policy: IGNORE (10096, 10109, 10111) | — |

ผลที่ **ไม่พบ**: Trivy ไม่พบช่องโหว่ใน `apps/web/package-lock.json`, `apps/mobile/pubspec.lock`, `training/module-03/refactoring-demo/package-lock.json`
(รวม dev dependencies ด้วย `--include-dev-deps` ก็ยังพบเพียง #2) · `npm audit` ของ web = 0 · ZAP baseline ไม่พบ High

## CVE / CVSS / Severity — อ่าน Finding #2 ทีละช่อง

| ช่อง | ค่า | ความหมาย |
|---|---|---|
| CVE | `CVE-2026-121707` | ชื่อกลางของช่องโหว่ (ใช้ค้นข้ามเครื่องมือ) — GitHub Advisory ใช้ `GHSA-7589-6fvf-x4pw` |
| CWE | `CWE-1333` Inefficient Regular Expression Complexity | *ประเภท* ของจุดอ่อน |
| CVSS v4.0 base | **8.7** | คะแนนความรุนแรงทั่วไป (ไม่รู้จักระบบของเรา) |
| Vector | `AV:N` ผ่าน network · `AC:L` ทำง่าย · `AT:N` ไม่ต้องมีเงื่อนไขพิเศษ · `PR:N` ไม่ต้อง login · `UI:N` ไม่ต้องให้ผู้ใช้กด · `VA:H` กระทบ Availability สูง (ReDoS ทำให้ event loop ค้าง) · `VC:N/VI:N` ไม่กระทบความลับ/ความถูกต้องของข้อมูล | |
| Severity | HIGH (CVSS 7.0–8.9) | Trivy ใช้ severity จากแหล่ง `ghsa` |
| Installed / Fixed | 3.20.0 / 3.22.1 | มี version ที่แก้แล้ว → แก้ได้ ("Status: fixed") |
| Context ของ RMS | effect ถูกเรียกผ่าน Prisma CLI เท่านั้น | **Risk ใน RMS ต่ำกว่า CVSS** — แต่ยังควรแก้ เพราะแก้ได้ถูก และอยู่ใน runtime image ด้วย (`trivy image rms-api:local` พบที่ `app/node_modules/effect`) |

## Supplementary — Container image scan (อ่านเพิ่มเติม — ไม่นับรวมในเวลาสอน)

`container/trivy-image-summary.txt`: นอกจาก `effect` แล้ว HIGH ส่วนใหญ่มาจาก **base image** `node:24-alpine`
(busybox, OpenSSL ของ Alpine 3.24.4 และ `tar` ที่ติดมากับ npm ใน `/usr/local/lib/node_modules/npm`) ไม่ใช่จากโค้ดของ RMS —
แก้ด้วยการ rebuild บน base image ใหม่ / ลบ npm ออกจาก runtime stage ไม่ใช่แก้ `package.json` (GitLab Container Scanning ใช้ Trivy และมีใน Free tier)

## Security regression (7.3)

- `regression/junit-security.xml`: 37 tests ผ่าน (4 smoke + 33 security) — รันด้วย `scripts/run-security-regression.sh`
  ซึ่งใช้ script เดียวกับ job `api:security-regression` (postgres:18-alpine ชื่อ `postgres` บน private network, trust auth,
  `JWT_SECRET` / `SEED_DEMO_PASSWORD` สุ่มใหม่ทุกครั้ง)
- `regression/mr-a-failure.txt`: เมื่อ apply `workshop/patches/mr-a-request-detail-shortcut.patch` — lint, typecheck, unit test
  (7) **ยังผ่าน** มีเพียง `[SEC-AUTHZ-02]` ที่ fail: `expected 404 "Not Found", got 200 "OK"`
- Mutation check เพิ่มเติม (sandbox): ปิด `forbidNonWhitelisted` → `[SEC-INPUT-01]` fail · ลบ `status: PENDING` ออกจาก
  `applyReview()` → test แบบ deterministic ใน `[SEC-WF-01]` fail ทุกครั้ง (test แบบ concurrent fail 3 ใน 5 ครั้ง — race test เป็น probabilistic)
