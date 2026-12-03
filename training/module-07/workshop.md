# Workshop 7.5 — DevSecOps Pipeline สำหรับ RMS (30 นาที)

## 1. Learning Objective

เมื่อจบ Workshop ผู้เรียนสามารถ:

- เพิ่ม / ปรับ job ใน GitLab CI ของ monorepo (API / Web) และเผยแพร่ผล test (JUnit, coverage)
- ต่อ SonarQube Quality Gate, SAST (Semgrep), SCA (Trivy) และ Security Regression Test เข้า pipeline
- อ่าน Job Failure → Pipeline Failure แล้วแยกได้ว่าเป็น test fail, security finding หรือ Quality Gate fail
- Triage finding (true / false positive), แก้ไข แล้วรัน pipeline ใหม่จนผ่าน
- อธิบายได้ว่า pipeline ที่ fail **block merge** ได้เมื่อเปิด *Pipelines must succeed* เท่านั้น

## 2. Prerequisites

| ต้องมี | ตรวจด้วย |
|---|---|
| Clone ของ RMS (training branch ที่มี `training/module-07/`) + git | `ls training/module-07/pipelines` |
| GitLab project **ของตัวเอง** (Free ก็พอ) ที่มี Runner แบบ Docker executor | หน้า Settings → CI/CD → Runners มี runner สีเขียว |
| (ทางเลือก) SonarQube จากผู้สอน: `SONAR_HOST_URL` + `SONAR_TOKEN` | ผู้สอนแจก token ในห้อง — **ห้าม commit** |
| ไม่มี Runner / GitLab? ใช้ **Local fallback**: Docker + bash (WSL2 บน Windows) | `docker run --rm hello-world` |
| Module 1–3 (test), Module 4 (SonarQube), 7.2–7.4 | — |

ผู้สอนเตรียม image ไว้ล่วงหน้า (ดู `instructor-guide.md`) — ใน Workshop **ห้ามแก้** project settings, secrets, protected branches หรือ
merge policies ของ project จริงของทีม ให้ทำใน project ส่วนตัวสำหรับฝึกเท่านั้น

## 3. Scenario

ทีม RMS จะเปิด Merge Request ทุกครั้งที่แก้โค้ด ทีมต้องการให้ pipeline ตอบคำถามนี้ก่อน merge:
*"โค้ดนี้ lint/type-check ผ่าน, test ทั้ง unit / component / security regression ผ่าน, ผ่าน Quality Gate,
ไม่มี security finding ที่ยังไม่ได้ triage และไม่มี dependency ที่มีช่องโหว่ระดับ HIGH ขึ้นไปใช่หรือไม่?"*

ระหว่าง Workshop จะเจอ 3 เหตุการณ์จริงของ RMS:

1. **SAST**: Semgrep แจ้ง `remote-property-injection` ใน `request-logger.middleware.ts`
2. **SCA**: Trivy พบ `effect` 3.20.0 — CVE-2026-121707 (HIGH) ที่ติดมากับ Prisma
3. **MR "perf: skip the extra permission lookup"** (`workshop/patches/mr-a-request-detail-shortcut.patch`) —
   lint / typecheck / unit test ผ่านหมด แต่ทำให้ user อ่านคำร้องของคนอื่นได้

## 4. Starter Code / Configuration

| ไฟล์ | หน้าที่ |
|---|---|
| `training/module-07/pipelines/gitlab-ci.starter.yml` | pipeline เริ่มต้น: `api:lint`, `web:lint` (lint + typecheck), `api:unit` + TODO ทีละ Step |
| `training/module-07/scripts/create-workshop-branch.sh` | สร้าง branch `workshop/m07-<user>` และคัดลอก starter เป็น `.gitlab-ci.yml` (ไม่ push ให้) |
| `training/module-07/security/semgrep/rms-rules.yml` | custom Semgrep rules ของ RMS |
| `training/module-07/workshop/patches/*.patch` | MR scenario + patch แก้ (ใช้ตอน Step 5 และ 7) |
| `apps/api/test/security/` | Security regression suite (`npm run test:security`) |

```bash
training/module-07/scripts/create-workshop-branch.sh      # -> workshop/m07-<user> + .gitlab-ci.yml (starter)
git remote add workshop <URL ของ GitLab project ของคุณ>     # ถ้ายังไม่มี
git push -u workshop workshop/m07-$(whoami)
```

## 5. Instructions

**Step 1 — เพิ่ม / ปรับ CI job (5 นาที)**
ใน `.gitlab-ci.yml` ทำ TODO (Step 1):

- `api:unit`: เพิ่ม `coverage:` regex, `artifacts:reports:junit` และ `coverage_report` (Cobertura)
- เพิ่ม job `web:test` (unit + component test ของ Next.js) แบบเดียวกัน

**Step 2 — รัน Lint และ Test ผ่าน GitLab CI (3 นาที)**
commit + push แล้วเปิด Build → Pipelines → ดู stage `lint` / `test`, แท็บ **Tests** และ coverage ของ job

**Step 3 — Integrate SonarQube (4 นาที)**
เพิ่ม job `sonarqube` (TODO Step 3) แล้วตั้ง CI/CD variables `SONAR_HOST_URL`, `SONAR_TOKEN` (Masked) ใน project ของคุณ
— ถ้าไม่มี SonarQube ให้ข้าม (job มี `rules` จึงไม่ถูกสร้างเมื่อไม่มี token)

**Step 4 — เพิ่ม Security Scanning (5 นาที)**
เพิ่ม `api:security-regression` (TODO Step 4 — มี `services: postgres`), `sast:semgrep` และ `sca:trivy` (`needs: []`) แล้ว push
— สังเกตว่า SAST / SCA เริ่มพร้อม lint และ **pipeline จะ fail** (เหตุการณ์ 1 และ 2)

**Step 5 — Merge Request ที่ไม่ผ่านเกณฑ์ (3 นาที)**

```bash
git switch -c mr/request-detail-shortcut
git apply training/module-07/workshop/patches/mr-a-request-detail-shortcut.patch
git commit -am "perf(api): skip the extra permission lookup on request detail"
git push -u workshop mr/request-detail-shortcut
```

เปิด MR จาก `mr/request-detail-shortcut` → `workshop/m07-<user>` (target branch ของคุณเอง)

**Step 6 — ตรวจ Pipeline Failure และ Block Merge (3 นาที)**
ใน MR: job ไหน fail, fail ด้วยเหตุผลอะไร (log / Tests tab / artifact) — กรอกตาราง:

| Job | ผล | ประเภท (Test / Security finding / Quality Gate) | หลักฐาน |
|---|---|---|---|
| | | | |

ใน project ส่วนตัว: Settings → Merge requests → Merge checks → เปิด **Pipelines must succeed** แล้วดูปุ่ม Merge ก่อน/หลังเปิด

**Step 7 — แก้ไขปัญหา (5 นาที)**

- MR scenario: แก้ `getById()` ให้กลับไปใช้ `findVisibleRequest()` (หรือ `git revert`)
- SAST: ตัดสินว่าเป็น true / false positive แล้วแก้ตามนั้น (ถ้าเป็น false positive ต้องมีเหตุผลอยู่ในโค้ด)
- SCA: แก้ dependency (ห้ามใช้ `npm audit fix --force` ที่ downgrade Prisma) — หรือ (ถ้าแก้ไม่ได้) ทำ risk acceptance ที่มีวันหมดอายุ

**Step 8 — รัน Pipeline ใหม่จนผ่าน (2 นาที)**
push แล้วรอให้ทุก blocking job เป็นสีเขียว → MR merge ได้

**ไม่มี Runner / GitLab** — ทำ Step 1–8 กับไฟล์เดียวกัน แต่รันแทนด้วย:

```bash
training/module-07/scripts/run-local-pipeline.sh       # ทุก job + สรุปผล (ไม่ใช่ GitLab pipeline)
# หรือรัน .gitlab-ci.yml จริงบนเครื่อง:  npx gitlab-ci-local --list  /  npx gitlab-ci-local api:unit
```

## 6. Expected Result

| เวลา | Blocking jobs ที่ fail | สาเหตุ |
|---|---|---|
| หลัง Step 2 | ไม่มี | api unit 7 passed (coverage ~16.7%), web 12 passed (~28.6%) — ค่าจาก sandbox |
| หลัง Step 4 | `sast:semgrep`, `sca:trivy` | 1 Semgrep finding; `effect` CVE-2026-121707 HIGH |
| MR (Step 5) | + `api:security-regression` | `[SEC-AUTHZ-02] … expected 404 "Not Found", got 200 "OK"` (lint / typecheck / unit **ผ่าน**) |
| Quality Gate fail (ถ้ามี SonarQube) | `sonarqube` | `QUALITY GATE STATUS: FAILED` → job fail |
| หลัง Step 7–8 | ไม่มี | pipeline passed → MR merge ได้ (เมื่อเปิด *Pipelines must succeed*) |

## 7. Verification Steps

- [ ] Pipeline มี stage `lint → test → quality → security` และ `sast:semgrep` / `sca:trivy` เริ่มพร้อม lint (`needs: []`)
- [ ] แท็บ Tests ของ pipeline แสดงผลจาก `junit-unit.xml`, `junit.xml`, `junit-security.xml`
- [ ] Job `api:unit` / `web:test` แสดง coverage % (มาจาก regex `Lines : xx%`)
- [ ] MR scenario: `api:security-regression` fail ที่ `SEC-AUTHZ-02` และ **ไม่ใช่** ที่ unit test
- [ ] ใน `.gitlab-ci.yml` ไม่มี token / password (ใช้ CI/CD variables และค่าสุ่มต่อ job)
- [ ] False positive มีเหตุผลกำกับในโค้ด; CVE แก้ด้วย dependency version ไม่ใช่ปิด scanner
- [ ] Local: `scripts/run-local-pipeline.sh` จบด้วย `all blocking jobs passed`

## 8. Reference Solution

ดู [`solutions.md`](solutions.md) และ [`pipelines/gitlab-ci.reference.yml`](pipelines/gitlab-ci.reference.yml)
(patch แก้ไข: `workshop/patches/fix-*.patch`)

## 9. Troubleshooting

| อาการ | สาเหตุ / วิธีแก้ |
|---|---|
| Job ค้าง `pending` / "no runners" | project ไม่มี runner → ใช้ shared runner หรือ Local fallback |
| `sonarqube` ไม่ปรากฏใน pipeline | ยังไม่ได้ตั้ง `SONAR_HOST_URL` / `SONAR_TOKEN` (rules ตั้งใจข้าม) |
| `sonarqube`: `Not authorized` / 401 | token ผิดหรือหมดอายุ — ขอใหม่จากผู้สอน |
| `api:security-regression`: `Can't reach database server at postgres:5432` | ลืม `services:` หรือ alias ไม่ใช่ `postgres`; runner ต้องเป็น Docker executor |
| `api:security-regression`: `JWT_SECRET must be at least 32 characters` | ยังไม่ได้ export `JWT_SECRET` ก่อน migrate/test |
| `Too many login attempts` ใน test | รัน suite ซ้ำหลายครั้งในแอปเดียวกันภายใน 1 นาที — suite นี้ boot app ใหม่ต่อไฟล์จึงไม่ควรเจอ; ตรวจ `LOGIN_RATE_LIMIT_PER_MINUTE` |
| `sast:semgrep`: ดาวน์โหลด `p/default` ไม่ได้ | ไม่มี internet ถึง semgrep.dev → ใช้ `OFFLINE=1 scripts/run-sast.sh` (RMS rules อย่างเดียว) |
| `sca:trivy`: `failed to download vulnerability DB` | Runner ออก internet ไม่ได้ (mirror.gcr.io) → ใช้ cache `.trivycache/` หรือ DB ที่ผู้สอนเตรียม |
| `web:build`: `Failed to fetch Inter from Google Fonts` | runner เข้า fonts.googleapis.com ไม่ได้ (next/font) |
| `dast:zap-baseline` ไม่ปรากฏ | ไม่ได้ตั้ง `DAST_TARGET_URL` — ตั้งใจ: DAST ทำเฉพาะ training environment ที่ได้รับอนุญาต |
| Pipeline เกิด 2 อันต่อการ push | ตรวจ `workflow:rules` (branch pipeline ถูกปิดเมื่อมี MR เปิดอยู่) |
| `run-dast.sh`: `Refusing to scan` | ตั้งใจ — script อนุญาตเฉพาะ localhost / host.docker.internal |
| macOS: `unbound variable` ใน script | ใช้ bash ของระบบ (3.2) ได้ — ถ้ายังพบให้รันด้วย `bash <script>` และแจ้งผู้สอน |
