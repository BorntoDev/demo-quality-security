# Module 7 — Solutions (Reference Solution ของ Workshop 7.5)

ไฟล์เฉลยเต็ม: [`pipelines/gitlab-ci.reference.yml`](pipelines/gitlab-ci.reference.yml) — ด้านล่างอธิบายทีละ Step พร้อมผลที่ได้จริงใน sandbox
(ผ่าน gitlab-ci-local / local scripts — **Not verified on a real GitLab instance**)

## Step 1–2 — JUnit + coverage และ `web:test`

```yaml
api:unit:
  extends: .api
  stage: test
  script:
    - >-
      npm run test:cov --
      --coverage.reporter=text-summary --coverage.reporter=lcov --coverage.reporter=cobertura
      --reporter=default --reporter=junit --outputFile.junit=reports/junit-unit.xml
  coverage: '/Lines\s*:\s*(\d+(?:\.\d+)?)%/'
  artifacts:
    when: always                                   # เก็บ report แม้ test fail
    paths: [apps/api/coverage/lcov.info]          # SonarQube ใช้ต่อ
    reports:
      junit: apps/api/reports/junit-unit.xml
      coverage_report:
        coverage_format: cobertura
        path: apps/api/coverage/cobertura-coverage.xml
```

`web:test` เหมือนกันแต่ `extends: .web` และ `--outputFile.junit=reports/junit.xml` (รันทั้ง `*.test.ts` และ component test `*.test.tsx`)
ผล sandbox: api 7 passed, `Lines : 16.71%` · web 12 passed, `Lines : 28.62%` (gitlab-ci-local อ่าน coverage จาก regex ได้ค่าเดียวกัน)

## Step 3 — SonarQube

```yaml
sonarqube:
  stage: quality
  image: { name: sonarsource/sonar-scanner-cli:12.5, entrypoint: [""] }
  needs: [api:unit, web:test, api:lint, web:lint]  # ต้องการ lcov.info + eslint.json
  variables:
    SONAR_USER_HOME: "$CI_PROJECT_DIR/.sonar"
    GIT_DEPTH: "0"
  script:
    - sonar-scanner -Dsonar.qualitygate.wait=true -Dsonar.qualitygate.timeout=300
  rules:
    - if: $SONAR_HOST_URL && $SONAR_TOKEN && $CI_PIPELINE_SOURCE == "merge_request_event"
    - if: $SONAR_HOST_URL && $SONAR_TOKEN && $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
  allow_failure: false
```

- ค่าอื่นอ่านจาก `sonar-project.properties` ที่ root (Module 4)
- `sonar.qualitygate.wait=true` → scanner รอผล Quality Gate; ถ้า FAILED จะจบด้วย exit code ≠ 0 → **job fail**
  (sandbox: gate "Sonar way" → `QUALITY GATE STATUS: PASSED`; gate ทดลอง "overall coverage < 80%" → `FAILED` ที่ 24.6%, `EXECUTION FAILURE`, exit 3)
- Community Build วิเคราะห์ได้ branch เดียว: analysis ของ MR จะไปทับผลของ project หลัก — branch / MR analysis ต้องใช้ Developer Edition ขึ้นไป

## Step 4 — Security jobs

```yaml
api:security-regression:
  extends: .api
  stage: test
  services:
    - name: postgres:18-alpine
      alias: postgres
  variables:
    POSTGRES_DB: request_management
    POSTGRES_USER: rms
    POSTGRES_HOST_AUTH_METHOD: trust          # ฐานข้อมูลใช้ครั้งเดียวทิ้ง: ไม่มี password ให้เก็บ
    DATABASE_URL: "postgresql://rms@postgres:5432/request_management?schema=public"
    NODE_ENV: test
  script:
    - export JWT_SECRET="$(head -c 48 /dev/urandom | base64)"
    - export SEED_DEMO_PASSWORD="ci-$(head -c 18 /dev/urandom | base64 | tr -dc 'A-Za-z0-9')"
    - npx prisma migrate deploy
    - npm run db:seed
    - npm run test:e2e -- --reporter=default --reporter=junit --outputFile.junit=reports/junit-security.xml
  artifacts:
    when: always
    reports: { junit: apps/api/reports/junit-security.xml }

sast:semgrep:
  stage: security
  image: semgrep/semgrep:1.187.0
  needs: []                                     # เริ่มทันที ขนานกับ lint
  variables: { SEMGREP_SEND_METRICS: "off" }
  script:
    - >-
      semgrep scan --config p/default --config training/module-07/security/semgrep/rms-rules.yml
      --metrics=off --error --json-output=semgrep.json --gitlab-sast-output=gl-sast-report.json apps
  artifacts: { when: always, paths: [semgrep.json, gl-sast-report.json] }

sca:trivy:
  stage: security
  image: { name: aquasec/trivy:0.77.0, entrypoint: [""] }
  needs: []
  variables: { TRIVY_CACHE_DIR: "$CI_PROJECT_DIR/.trivycache", TRIVY_NO_PROGRESS: "true" }
  cache: { key: trivy-db, paths: [.trivycache/] }
  script:
    - trivy fs --scanners vuln --format json --output trivy-sca.json .
    - trivy convert --format table --severity HIGH,CRITICAL --exit-code 1 trivy-sca.json
  artifacts: { when: always, paths: [trivy-sca.json] }
```

ผลบน base code (ยังไม่แก้): `sast:semgrep` **FAIL** (1 finding) · `sca:trivy` **FAIL** (HIGH 1) · `api:security-regression` passed (37)

## Step 5–6 — วิเคราะห์ความล้มเหลว

| Job | ผล | ประเภท | หลักฐาน |
|---|---|---|---|
| `api:lint`, `api:typecheck`, `api:unit` | passed | — | MR นี้ไม่ทำให้ lint / unit test fail (unit test ไม่ได้ทดสอบ `getById` กับผู้ใช้คนอื่น) |
| `api:security-regression` | **failed** | Test (security regression) | `[SEC-AUTHZ-02] … expected 404 "Not Found", got 200 "OK"` — `security-reports/regression/mr-a-failure.txt` |
| `sast:semgrep` | **failed** | Security finding (SAST) | `remote-property-injection` ที่ `request-logger.middleware.ts:26` |
| `sca:trivy` | **failed** | Security finding (SCA) | `effect 3.20.0 CVE-2026-121707 HIGH, fixed 3.22.1` |
| `sonarqube` | passed / failed | Quality Gate | `QUALITY GATE STATUS: …` |

| คำ | เกิดเมื่อ | ผลต่อ Merge |
|---|---|---|
| **Job failure** | script ของ job จบด้วย exit code ≠ 0 (test fail, `semgrep --error`, `trivy --exit-code 1`, Quality Gate FAILED) | ถ้า job มี `allow_failure: true` → แค่ warning |
| **Pipeline failure** | มี job ที่ `allow_failure: false` (ค่า default) fail → job ใน stage ถัดไปถูก skip | ไม่ block อะไรเองโดยอัตโนมัติ |
| **SonarQube Quality Gate failure** | เงื่อนไขของ gate ใน SonarQube ไม่ผ่าน | กลายเป็น job failure **เฉพาะ** เมื่อใช้ `sonar.qualitygate.wait=true` |
| **GitLab merge requirement** | ตั้งใน Settings → Merge requests → Merge checks (**Pipelines must succeed** — มีใน Free) | ปุ่ม Merge ถูก block เมื่อ pipeline ล่าสุดของ MR fail / ยังไม่จบ |

## Step 7 — แก้ไข

**MR scenario A** — คืน permission check (ทางที่ง่ายที่สุด: `git revert HEAD` หรือ `git apply -R` patch):

```typescript
async getById(actor: AuthUser, id: number): Promise<RequestResponseDto> {
  return toRequestResponse(await this.findVisibleRequest(actor, id));
}
```

ประเด็นสำหรับ review: "users only see ids from their own list" เป็นสมมติฐานของ UI — API ต้องตรวจสิทธิ์เองทุกครั้ง
(id เป็นเลขเรียงลำดับ เดาได้) และต้องตอบ 404 เหมือน id ที่ไม่มีอยู่

**SAST — false positive** (`workshop/patches/fix-sast-triage-false-positive.patch`):

```typescript
    // Triaged false positive (Module 7): the key is the constant 'x-request-id', not user input.
    // nosemgrep: javascript.express.security.audit.remote-property-injection.remote-property-injection
    request.headers[REQUEST_ID_HEADER] = requestId;
```

ระบุ rule id เสมอ (ไม่ใช่ `nosemgrep` เปล่า) เพื่อไม่ให้ปิด rule อื่นในบรรทัดเดียวกัน และให้ reviewer เห็นเหตุผลใน MR — ผล: `Findings: 0`, job passed

**SCA — upgrade transitive dependency** (`workshop/patches/fix-sca-effect-override.patch`):

```json
  "overrides": {
    "effect": "3.22.1"
  }
```

แล้ว `npm install` ใน `apps/api` (lockfile เปลี่ยนเฉพาะ `node_modules/effect`) — ผล sandbox: `npm audit` 0 vulnerabilities,
typecheck ผ่าน, unit 7 / e2e 36 ผ่าน, `prisma migrate status` ใช้งานได้, `sca:trivy` passed
ไม่ใช้ `npm audit fix --force` เพราะจะ downgrade เป็น `prisma@6.12.0` (breaking change)

ทางเลือกเมื่อยังแก้ไม่ได้: risk acceptance ที่มีเจ้าของ เหตุผล และวันหมดอายุ —
`security/trivy/trivyignore.example.yaml` (`--ignorefile` → exit 0 จนถึง `expired_at`)

## Step 8 — ผลหลังแก้

gitlab-ci-local บน commit ที่ apply fix ทั้งสอง: `sast:semgrep` passed (0 findings), `sca:trivy` passed, `api:unit` passed (npm ci ด้วย lockfile ใหม่)
และ `api:security-regression` กลับมาผ่านเมื่อถอด MR scenario A ออก

## คำถามชวนคิด (เฉลย)

1. **ทำไม MR A ผ่าน unit test แต่ fail ที่ security regression?** — unit test ของ `RequestsService` mock repository และไม่มี case "ผู้ใช้คนอื่นเปิด id ของเรา";
   security regression test boot แอปจริง (guard + service + DB) และ assert พฤติกรรมด้านความปลอดภัยโดยตรง
2. **ทำไม RMS ตอบ 404 ไม่ใช่ 403 สำหรับคำร้องของคนอื่น?** — 403 บอกว่า "มีอยู่แต่คุณไม่มีสิทธิ์" = เปิดเผยการมีอยู่ของข้อมูล; RMS ตอบ 404
   เหมือน id ที่ไม่มี (ดู `findVisibleRequest()`) — แต่ USER ที่เรียก `/approve` ได้ **403** เพราะ `RolesGuard` ตรวจ role ก่อนถึง service
3. **ปิด rule หรือ downgrade severity ไปเลยได้ไหม?** — ได้ในทางเทคนิค แต่จะซ่อนกรณีจริงในอนาคตด้วย; triage ทีละ finding แล้วบันทึกเหตุผล
4. **ทำไม DAST เป็น `allow_failure: true`?** — ขึ้นกับ environment ภายนอก (ล่ม / ข้อมูลเปลี่ยน) และ finding ต้องให้คน triage; ใช้ report ประกอบ review
   — ถ้าต้องการให้ block ให้เปลี่ยน rule ที่สำคัญใน `baseline-rules.tsv` เป็น `FAIL` แล้วเอา `allow_failure` ออก
   (sandbox: ตั้ง 10038 เป็น FAIL → `FAIL-NEW: 1`, exit 1)
