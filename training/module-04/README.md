# Module 4 — Code Quality & Code Review (1 ชม. 15 นาที)

- เข้าใจหลักการ Code Quality และ Clean Code
- ระบุ Code Smell และ Technical Debt ได้
- อ่านและวิเคราะห์ผลจาก SonarQube ได้
- Review Code และให้ Constructive Feedback ได้
- Refactor Code โดยใช้ Test ตรวจสอบพฤติกรรมเดิม

> เอกสารใน branch `training/m04` (training branch ไม่ใช่ `main`) — โค้ดที่มีปัญหาโดยตั้งใจอยู่ใน `training/module-04/` เท่านั้น ไม่มีอะไรใน `apps/` เปลี่ยน

## ไฟล์ใน Module นี้

| ไฟล์ / โฟลเดอร์ | สำหรับ | เนื้อหา |
|---|---|---|
| [`instructor-guide.md`](instructor-guide.md) | ผู้สอน | ลำดับการสอน 75 นาที, Demo script, Known Issues ของ Workshop + ควรจับได้ด้วยอะไร |
| [`workshop.md`](workshop.md) | ผู้เรียน | 4.4 Merge Request Workshop (9 หัวข้อมาตรฐาน) |
| [`solutions.md`](solutions.md) | ผู้สอน / หลัง Workshop | Reference Review Comments + Reference Solution + ผลที่วัดได้ |
| [`code-review-checklist.md`](code-review-checklist.md) | ทุกคน | Checklist 10 หมวด (Business Logic … Accessibility, Merge readiness) |
| [`review-comments.md`](review-comments.md) | ทุกคน | ป้าย Blocking / Suggestion / Question / Nitpick + ตัวอย่าง comment ไม่ดี vs ดี |
| [`examples/`](examples/) | 4.1 | Before / After refactoring 3 ตัวอย่าง + Vitest behaviour tests (40 passed) |
| [`workshop/`](workshop/) | 4.4 | `start-workshop.sh`, starter / solution `.patch`, requirement RMS-142, MR description |
| [`.gitlab/merge_request_templates/Default.md`](../../.gitlab/merge_request_templates/Default.md) | 4.3 | MR template ของ RMS (เพิ่มบรรทัด SonarQube quality gate) |

## Static analysis ที่ตั้งค่าไว้แล้ว

| App | คำสั่ง | Config |
|---|---|---|
| API | `npm run lint` · `npm run typecheck` · `npm run lint:report` (JSON สำหรับ SonarQube) | `apps/api/eslint.config.js`, `tsconfig.json` (strict) |
| Web | `npm run lint` · `npm run typecheck` · `npm run lint:report` | `apps/web/eslint.config.mjs` (Next.js + React Hooks + jsx-a11y) |
| Mobile | `flutter analyze` · `flutter test --coverage` | `apps/mobile/analysis_options.yaml` (strict-casts / strict-inference / strict-raw-types) |

## SonarQube สำหรับ Local Training

### Version ที่ตรวจสอบแล้ว (Verified ใน cloud sandbox ของการเตรียมงาน)

| | ค่า |
|---|---|
| Server | **SonarQube Community Build 26.11.0.134175** — Docker image `sonarqube:26.11.0.134175-community` (= `sonarqube:community` ณ วันที่ตรวจ), MQR mode (Software qualities: Security / Reliability / Maintainability) |
| Database | Embedded H2 (ค่าเริ่มต้นของ image) — ใช้ประเมิน / อบรมเท่านั้น อัปเกรด version ไม่ได้ |
| Scanner | `sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0` (SonarScanner CLI 8.5.0.16571, = `latest` ณ วันที่ตรวจ) — ใน sandbox รันด้วย `--user root` และ volume cache `/opt/sonar-scanner/.sonar/cache` เพราะไฟล์ใน repo เป็นของ root |
| Default Quality Profile (TS/JS) | **Sonar way core** · Quality Gate: **Sonar way** |

### 1) เปิด SonarQube (ผู้สอนเปิดเครื่องเดียว ผู้เรียนใช้ร่วมกันได้)

```bash
docker run -d --name rms-sonarqube -p 9000:9000 \
  -v rms-sonarqube-data:/opt/sonarqube/data \
  -v rms-sonarqube-extensions:/opt/sonarqube/extensions \
  -v rms-sonarqube-logs:/opt/sonarqube/logs \
  sonarqube:26.11.0.134175-community
# รอจน http://localhost:9000/api/system/status ตอบ "status":"UP" (~1–2 นาที)
```

- ใช้ RAM ราว 2 GB+ (Elasticsearch + Web + Compute Engine) — ปิด service ที่ไม่ใช้ก่อน
- Linux host: ต้องตั้ง `sudo sysctl -w vm.max_map_count=262144` (Docker Desktop บน macOS / Windows ตั้งให้แล้ว)
- Login ครั้งแรก `admin` / `admin` → ระบบบังคับเปลี่ยนรหัส → **My Account → Security → Generate Token** (type *Global Analysis* หรือ *Project Analysis*)
- เก็บ token ใน environment variable ของเครื่อง (`export SONAR_TOKEN=…`) — **ห้าม commit token / รหัสผ่านลง repository**

### 2) สร้าง Report จาก Test จริง

```bash
(cd apps/api && npm run test:cov && npm run lint:report)
(cd apps/web && npm run test:cov && npm run lint:report)
```

ผลใน sandbox (Verified): API 7 tests passed, line coverage 16.71% · Web 12 tests passed, line coverage 28.62% · ESLint 0 problems ทั้งสอง app

### 3) รัน Scanner จาก root ของ repository

```bash
# Linux
export SONAR_HOST_URL=http://localhost:9000 SCANNER_NETWORK="--network host"
# macOS / Windows (Docker Desktop) — Not verified
export SONAR_HOST_URL=http://host.docker.internal:9000 SCANNER_NETWORK=""

docker run --rm $SCANNER_NETWORK -v "$PWD:$PWD" -w "$PWD" \
  -e SONAR_HOST_URL -e SONAR_TOKEN sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0 \
  -Dsonar.projectKey=rms-m04-<ชื่อ>      # ผู้สอนวิเคราะห์ main ด้วย key ใน properties (request-management-system) ได้โดยไม่ใส่บรรทัดนี้
```

> **สำคัญ:** ต้อง mount ด้วย **path เดียวกับเครื่อง** (`-v "$PWD:$PWD" -w "$PWD"`) เพราะ `reports/eslint.json` เก็บ absolute path
> ถ้าใช้ `-v "$PWD:/usr/src"` แบบเดิม scanner ยังผ่าน แต่ log เตือน `No input file found …` 135 ครั้ง และ **issue จาก ESLint หายทั้งหมด** (Verified)

ผลของ `main` ใน sandbox (project `request-management-system`, Verified): 4.4k lines of code (TS 4,296 + CSS 94), Coverage 25.1% (972 lines to cover), Duplications 0.0%, **2 issues** (`typescript:S8786` regex backtracking — Reliability / Medium ใน `apps/web/src/features/auth/validation.ts:8` และ `apps/web/src/lib/backend.ts:11`), Security Hotspots 0, Quality Gate **Passed**

### 4) Feature ที่ Community Build รองรับ — สอนเฉพาะที่ใช้ได้จริง

| Feature | Community Build 26.11 | หลักฐาน |
|---|---|---|
| TypeScript / JavaScript / CSS analysis, ESLint import, LCOV coverage | ใช้ได้ | Verified (scan ของ `main`) |
| **Dart / Flutter** (`apps/mobile`) | ไม่รองรับ — ไฟล์ `.dart` ไม่ถูก index เลย — ใช้ `flutter analyze` + `flutter test --coverage` แทน | Verified (`ncloc_language_distribution = css;ts`) · Dart อยู่ใน Developer Edition ขึ้นไป (Sonar docs) |
| Branch analysis (`sonar.branch.name`) | ไม่รองรับ — scanner หยุดด้วย *"Developer Edition or above is required"* | Verified |
| Pull / Merge Request analysis + decoration (`sonar.pullrequest.*`) | ไม่รองรับ — ข้อความเดียวกัน | Verified |
| Injection / taint analysis (SQLi, XSS) | ไม่รองรับ — หน้า Summary แสดง *"Limited security analysis"* | Verified (UI) |
| New Code = **Previous version** (default) | ใช้ได้ — เปลี่ยน `sonar.projectVersion` แล้ววิเคราะห์ใหม่ | Verified (Clean as You Code ด้านล่าง) |
| New Code = Number of days / Specific analysis | มีในเอกสาร ไม่ได้ใช้ใน Workshop | Proposed |
| New Code = Reference branch | ตั้งได้ แต่ Community วิเคราะห์ได้ branch เดียว → New Code = 0 บรรทัด | Verified (ไม่ใช้สอน) |
| Quality Gate **Sonar way**: 0 new issues, hotspots reviewed, coverage ≥ 80%, duplication ≤ 3% (New Code) | ใช้ได้ — แก้ไม่ได้ (built-in) — Copy แล้วแก้ได้ | Verified (UI + API) |
| Small-change rule: เงื่อนไข coverage / duplication ถูกข้ามเมื่อบรรทัดใหม่น้อย | ใช้ได้ (ค่าเริ่มต้น) | Verified — starter มี 11 new lines to cover → coverage 0.0% ถูกข้าม |
| Quality Profiles: Sonar way **core** (default) / **extended** / **comprehensive** + สร้าง profile เอง | ใช้ได้ | Verified (`rms-m04-examples`: core 0 issues → extended 6 issues) |

GitLab CI integration ของ SonarQube สอนใน Module 7

### 5) Clean as You Code — วิธีทำซ้ำ (Verified)

```bash
# 1. Baseline: วิเคราะห์ main เป็น version 1.0.0
docker run … sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0 -Dsonar.projectKey=rms-m04-<ชื่อ> -Dsonar.projectVersion=1.0.0
# 2. สร้างการเปลี่ยนแปลง (commit หลังข้อ 1) — เช่น bash training/module-04/workshop/start-workshop.sh
# 3. วิเคราะห์อีกครั้งเป็น version 1.1.0 → New Code = บรรทัดที่ commit หลัง baseline
docker run … sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0 -Dsonar.projectKey=rms-m04-<ชื่อ> -Dsonar.projectVersion=1.1.0
```

SonarQube ตัดสินว่าบรรทัดไหน "ใหม่" จาก **วันที่ใน git blame** เทียบกับ baseline — ถ้า commit เกิด *ก่อน* baseline analysis บรรทัดนั้นไม่นับเป็น New Code
Community Build เก็บผลได้ branch เดียวต่อ project → ผู้เรียนแต่ละคนใช้ `projectKey` ของตัวเอง

## Code Review

- Checklist: [`code-review-checklist.md`](code-review-checklist.md) · วิธีเขียน comment: [`review-comments.md`](review-comments.md)
- Template: [`.gitlab/merge_request_templates/Default.md`](../../.gitlab/merge_request_templates/Default.md) — GitLab แสดงให้อัตโนมัติเมื่อสร้าง MR (ไฟล์ชื่อ `Default.md` ใน `.gitlab/merge_request_templates/`)

## หลักการที่ `apps/` ใช้อยู่แล้ว (ใช้เป็นตัวอย่าง "After")

| หลักการ | ตัวอย่างในโค้ด |
|---|---|
| Single Responsibility | Controller / Service / Repository แยกกัน (`apps/api/src/requests/`) |
| No magic numbers / strings | `REQUEST_LIMITS`, `REQUEST_MESSAGES` (`request.rules.ts`) |
| Pure functions สำหรับ business rules | `decideReview()` (`review.ts`) |
| Explicit mapping (ไม่ส่ง entity ออก API ตรง ๆ) | `toRequestResponse()` (`request.mapper.ts`) |
| Discriminated union สำหรับ state | `QueryState<T>` (`apps/web/src/lib/use-api-query.ts`), `AsyncState<T>` (mobile) |
