# Module 4 — Instructor Guide (1 ชม. 15 นาที)

> Verified = รันจริงใน cloud sandbox ของการเตรียมงาน (ไม่ใช่เครื่องผู้สอน) · Proposed = เตรียมไว้ ยังไม่ได้รัน · Not verified on GitLab = ไม่มี GitLab instance ตอนเตรียม

## ลำดับการสอน

| เวลา | หัวข้อ | สิ่งที่ทำ | ใช้ |
|---|---|---|---|
| 0:00–0:15 | 4.1 Code Quality Fundamentals | Why → Clean Code → Smells → Tech Debt → Refactor ด้วย Test · **Demo** `examples/` | `1_case_refactoring_with_tests.md` |
| 0:15–0:30 | 4.2 SonarQube | Static analysis → อ่าน Summary / Issue / Measures → Profile vs Gate → **Demo Clean as You Code** | SonarQube ของผู้สอน, `2_case_sonarqube_read_issues.md` |
| 0:30–0:45 | 4.3 Code Review | Why → Checklist → Auto vs Human → Comment labels → MR template | `3_case_code_review_small_diff.md`, `code-review-checklist.md`, `review-comments.md` |
| 0:45–1:15 | 4.4 Workshop | RMS-142 review เป็นคู่ → เฉลย → แก้ → ตรวจซ้ำ → Merge readiness | `4_case_mr_automated_checks.md`, `5_case_mr_human_review.md`, `6_case_mr_fix_and_verify.md` |

## เตรียมก่อนวันสอน

- [ ] Branch ที่มี `training/module-04/` (training branch ไม่ใช่ `main`) อยู่ใน repo ที่ผู้เรียน clone
- [ ] ผู้เรียน: `apps/api` → `npm install`; PostgreSQL + `npm run db:seed` (สำหรับ e2e) — ส่งให้ทำก่อนวันเรียน
- [ ] `examples/`: `npm install && npm test` → 40 passed (ไม่ต้องใช้ database)
- [ ] SonarQube ตาม [Case 2](2_case_sonarqube_read_issues.md) — image `sonarqube:26.11.0.134175-community` + scanner `sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0` (pull ล่วงหน้า) เปิดล่วงหน้า ≥ 10 นาที (start ~1–2 นาที), RAM ≥ 2 GB ว่าง
- [ ] เปลี่ยนรหัส admin, สร้าง **Global Analysis token** สำหรับผู้เรียน (หรือ Project token ต่อคน) แจกผ่านช่องทางส่วนตัว ไม่เขียนบนสไลด์
- [ ] วิเคราะห์ล่วงหน้า (ใช้ตอน Demo และเป็น fallback):
  1. `main` → project `request-management-system` (version 1.0.0)
  2. `examples/` → project `rms-m04-examples` แล้วตั้ง Profile **Sonar way extended** ให้ project นี้ แล้ววิเคราะห์อีกครั้ง
  3. Workshop: `rms-m04-workshop` — baseline branch ที่ผู้เรียน clone (1.0.0) → *หลังจากนั้น* รัน `start-workshop.sh` → วิเคราะห์ starter (1.1.0) — เก็บหน้า Summary ที่ **Failed** ไว้เปิดตอนสอน (ถ้าวิเคราะห์ solution ต่อ หน้า Summary จะเป็นของ solution — วิเคราะห์ starter ซ้ำก่อนสอน หรือใช้ภาพในเอกสาร)
- [ ] (ถ้ามี GitLab) สร้าง project สำหรับ demo และลอง push branch `workshop/m04-overdue-requests` + เปิด MR ด้วย template `Default` — *Not verified on GitLab*
- [ ] (ทางเลือก) `npm run db:seed:perf` บน database ของผู้สอน เพื่อโชว์ผล performance ของ starter (~7,300 items / 2.8 MB)

## 4.1 Code Quality Fundamentals (15 นาที)

1. **Why Code Quality? (2 นาที)** — "Code ที่ทำงานได้" vs "Code ที่มีคุณภาพ": ทั้ง `before.ts` และ `after.ts` ผ่าน Test ชุดเดียวกัน แต่ต้นทุนการแก้ครั้งต่อไปไม่เท่ากัน
2. **Clean Code Principles (3 นาที)** — Naming, Readability, SRP, SoC, DRY/KISS/YAGNI, Maintainability → ชี้ตัวอย่างจริงใน `apps/` (`apps/api/src/requests/`: Controller / Service / Repository, `request.rules.ts`, `review.ts`, `request.mapper.ts`)
3. **Common Code Smells (5 นาที)** — **Demo**: เปิด `examples/src/01-review-sla/before.ts` ให้ผู้เรียนนับ smell (30 วินาที) แล้วเปิด `after.ts`; โชว์ God Class (`03-god-class/before.ts` 161 บรรทัด vs `after/` 5 ไฟล์)
4. **Technical Debt (2 นาที)** — debt = ต้นทุนการแก้ในอนาคต; ไม่ใช่ทุก smell ต้องแก้ทันที — แก้เมื่อแตะโค้ดนั้น (โยงไป Clean as You Code ใน 4.2)
5. **Refactoring with Confidence (3 นาที)** — **Demo**: `npm test` (40 passed) → แก้ `>=` เป็น `>` ใน `01-review-sla/after.ts` → 1 failed → แก้กลับ; ย้ำ "Test Behavior, Not Implementation Detail" (Module 3) ว่าทำไม Test ไม่ต้องแก้เลยตอนแยก God Class

## 4.2 SonarQube (15 นาที)

1. **Static Analysis (2 นาที)** — วิเคราะห์ source โดยไม่รันโปรแกรม; ESLint/`tsc`/`flutter analyze` อยู่ใน editor แล้ว SonarQube รวมผล + coverage + duplication + history
2. **อ่าน Report (5 นาที)** — **Demo** project `request-management-system`: Summary → Overall Code (Security / Reliability / Maintainability, Coverage 25.1%, Duplications 0.0%) → Issues → เปิด `S8786` ใน `apps/web/src/features/auth/validation.ts` → แท็บ *Why is this an issue?*
   - คำถามชวนคิด: issue เดียวกันใน `apps/web/src/lib/backend.ts` (regex กับค่า `API_URL` จาก env) เสี่ยงเท่ากันไหม? → การ triage: Fix / Accept / False positive ต้องใช้ context
3. **Metrics (3 นาที)** — Measures → Coverage (ไฟล์ไหน 0%), Cognitive vs Cyclomatic Complexity (`rms-m04-examples`: SLA before 32 → after 4), Duplications (God Class before 22 บรรทัด)
4. **Quality Profile vs Quality Gate (2 นาที)** — Profile = กฎที่ใช้ตรวจ (core → 0 issues, extended → 6 issues ในโค้ดเดียวกัน); Gate = เงื่อนไขผ่าน/ไม่ผ่าน (Sonar way: 4 เงื่อนไขบน New Code)
5. **Clean as You Code (3 นาที)** — **Demo** `rms-m04-workshop`: Overall มี 2 issues เดิม แต่ Gate ดูเฉพาะ New Code → starter (1.1.0) **Failed** 3 new issues; ชี้ข้อความ *"conditions … ignored because of the small number of New Lines"* (coverage 0.0% ถูกข้าม)
   - ห้ามสอน: branch / MR analysis, MR decoration, Dart — Community Build ไม่รองรับ (Verified); การต่อกับ GitLab CI อยู่ใน Module 7

## 4.3 Code Review Best Practices (15 นาที)

1. **Why Code Review? (2 นาที)** — หา defect, แชร์ความรู้, มาตรฐานร่วม; ไม่ใช่การจับผิดคน
2. **Checklist (4 นาที)** — เดิน [code-review-checklist.md](code-review-checklist.md) เร็ว ๆ เน้นหมวด 0 (อ่าน requirement + ตรวจ checkbox), 6 Performance, 7 Security
3. **Automated vs Human (3 นาที)** — สิ่งที่เครื่องมือถนัด (format, unused, complexity, duplication, coverage, pattern ที่รู้จัก) vs คน (requirement, business rule, สิทธิ์ตาม role, design, performance ตามปริมาณข้อมูลจริง) → เครื่องมือก่อน คนทีหลัง
4. **Constructive Feedback (4 นาที)** — ป้าย Blocking / Suggestion / Question / Nitpick + ตาราง Bad vs Good ใน [review-comments.md](review-comments.md)
5. **Preparing a Good MR (2 นาที)** — `.gitlab/merge_request_templates/Default.md`: เล็ก, มี issue link, บอกวิธีทดสอบ, ติ๊กเฉพาะที่ทำจริง, self-review ก่อนขอ review

## 4.4 Merge Request Workshop (30 นาที)

| นาที | กิจกรรม |
|---|---|
| 0–3 | ทุกคนรัน `start-workshop.sh` · เปิด MR (GitLab) หรือ `git diff` (Local) |
| 3–7 | อ่าน `requirement.md` + diff + MR description |
| 7–11 | `npm run lint`, `npm test`; ผู้สอนเปิดหน้า SonarQube ของ starter (Failed) |
| 11–20 | Review เป็นคู่ + เขียน comment (≥ 5, มีป้าย) |
| 20–23 | รวบรวมบนกระดาน → เปิดตาราง Known Issues ด้านล่าง |
| 23–28 | **ค่าเริ่มต้น:** `start-workshop.sh --solution` + เดิน `git diff HEAD~1` เทียบกับ comment · รัน test / e2e / Sonar ซ้ำ (แก้เองเป็น stretch) |
| 28–30 | Merge readiness + สรุป: เปิดผล "แก้ตามเครื่องมืออย่างเดียว" (Gate เขียวแต่ e2e ยัง fail 6) |

### Known Issues ใน Starter และควรถูกจับด้วยอะไร

H = Human Review · A = Automated Analysis (ESLint / `tsc` / SonarQube) · T = Testing · **ตัวหนา** = ช่องทางหลักที่ควรจับได้

| # | ปัญหา | ประเภท | ตำแหน่ง (starter) | H | A | T | เหตุผล |
|---|---|---|---|---|---|---|---|
| 1 | USER เรียก `/api/requests/overdue` ได้ และเห็นคำร้องของทุกคน (ไม่มี `@Roles(ADMIN)`, Service ไม่รับ `actor`) | Security — Broken Access Control / Information Disclosure | `requests.controller.ts:57`, `requests.service.ts:54` | **Yes** | No | **Yes** e2e USER → 403 | เครื่องมือไม่รู้ว่าข้อมูลนี้ของ ADMIN เท่านั้น (เป็นกฎธุรกิจของ RMS ไม่ใช่ pattern); Community Build ไม่มี taint analysis และนี่ก็ไม่ใช่ injection — คนต้องเทียบกับ AC4 + checklist §7 แล้ว **ล็อกด้วย security regression test** (Module 7) |
| 2 | REJECTED ถูกนับเป็น overdue (`status != 'APPROVED'`) | Business Logic Bug | `requests.service.ts:60` | **Yes** | บางส่วน — ESLint `eqeqeq` ชี้บรรทัดนี้แต่เรื่อง `!=` ไม่ใช่เรื่องสถานะ | **Yes** unit / e2e "เฉพาะ PENDING" | ถูกต้องทาง syntax ทุกอย่าง — ผิดเพราะไม่ตรง requirement; ต้องอ่าน AC1 หรือมี test ที่เขียนจาก requirement |
| 3 | `days` ไม่ validate: `abc` → 200 + `[]`, `0`/ลบ → ทุกรายการ, `2.5` → 2, `31` ผ่าน | Missing Error Handling / Input Validation | `requests.controller.ts:58`, `requests.service.ts:56` | **Yes** | บางส่วน — Sonar `S7773` แนะนำ `Number.parseInt` (ไม่เกี่ยวกับ validation) | **Yes** e2e 400 cases | เครื่องมือไม่รู้ช่วงค่าที่ถูกต้อง (1–30) และ "200 + list ว่าง" ไม่ใช่ error ที่ runtime เห็น — test ขอบเขตจับได้แน่นอนที่สุด |
| 4 | โหลดคำร้องทั้งตาราง (ทุกสถานะ ทุก user + include) แล้ว filter/sort ใน JS, ไม่มี limit | Performance | `requests.repository.ts:56`, `requests.service.ts:57–67` | **Yes** | บางส่วน — ESLint/Sonar ชี้ `limit` ที่ไม่ได้ใช้ (อาการ ไม่ใช่สาเหตุ) | Yes performance test (Module 8) | Unit test ใช้ mock / e2e ใช้ข้อมูล 10 แถวจึงเร็วเสมอ — คนที่รู้ขนาดข้อมูลจริงและ index (`@@index([status, createdAt])`) เห็นได้ทันที; วัดจริง 10,000 แถว: ~7,300 items / 2.8 MB / median 0.17–0.28 s vs 50 items / 18 KB / ~0.02 s |
| 5 | ไม่มี Test ของ feature ใหม่ (`// TODO: add unit tests`) | Missing Test Coverage | ทั้ง MR | **Yes** | บางส่วน — Sonar coverage on New Code 0.0% **แต่เงื่อนไขถูกข้าม** (11 lines to cover < 20) | — | Quality Gate ไม่ fail เรื่องนี้ใน MR เล็ก → คนต้องถามหา test (checklist §8); ใน MR ที่ใหญ่กว่า Gate จะจับได้ |
| 6 | `Date.now()` แทน `Clock` ที่ inject | Design / Testability | `requests.service.ts:61` | **Yes** | No | (เขียน test ยาก) | Pattern ของโปรเจกต์ (Module 2) — เครื่องมือไม่รู้ convention นี้ |
| 7 | Magic number `86400000`, ชื่อ `d`/`r`/`res`/`all`, `if` ซ้อน, comment ทวนโค้ด | Code Smell | `requests.service.ts:53–66` | **Yes** | No ใน Sonar way core (`S109` magic number ไม่อยู่ใน built-in profile) | No | เรื่องความอ่านง่าย — คนตัดสิน (Suggestion/Nitpick) |
| 8 | ไม่มี Swagger decorators เหมือน endpoint อื่น | Maintainability / API docs | `requests.controller.ts:57` | **Yes** | No | No | ความสอดคล้องกับ convention ของทีม |
| 9 | `limit` ประกาศแต่ไม่ใช้, `!=` | Code Smell (lint) | `requests.service.ts:55, 60` | Yes | **Yes** ESLint 2 errors → Sonar external issues | No | กฎทั่วไปที่เครื่องมือจับได้ 100% — คนไม่ควรเสียเวลาเขียน comment ทีละจุด |
| 10 | `parseInt` → `Number.parseInt` | Code Smell | `requests.service.ts:56` | – | **Yes** Sonar `S7773` | No | rule ใน Sonar way core |
| 11 | MR description ติ๊ก "lint pass" และ "authorization checked" แต่ไม่จริง | Process | `workshop/mr-description.md` | **Yes** | (CI จะฟ้อง lint — Module 7) | – | ฝึก "Trust, but verify" |

ประเด็นสรุปที่ต้องได้: เครื่องมือจับได้ข้อ 9–10 ครบ และให้ "เบาะแส" ของข้อ 2–4 แต่ **ปัญหาที่ร้ายแรงที่สุด (1–5) ต้องใช้คน + Test** — Quality Gate เขียวไม่ได้แปลว่าพร้อม Merge

### ถ้าไม่มี GitLab / SonarQube / Database

- ไม่มี GitLab → Local Fallback ใน Case 4–5 (`git show HEAD` / IDE + `workshop/review-RMS-142.md`) — ผลการเรียนรู้เหมือนกัน
- SonarQube ล่ม / เครื่องผู้เรียนไม่พอ → ผู้สอนเปิดผลที่วิเคราะห์ไว้ล่วงหน้า หรือใช้ตัวเลขในตาราง "ผลที่ควรเห็น" ของ Case 4–6
- ไม่มี database → ข้าม e2e ใช้ `npm test` + `npm run lint` + การอ่านโค้ด

### Reset หลัง Workshop

```bash
git switch <branch ที่ clone มา>     # branch ที่มี training/module-04/ (ไม่จำเป็นต้องเป็น main)
git branch -D workshop/m04-overdue-requests workshop/m04-overdue-requests-fix workshop/m04-overdue-requests-solution
```

SonarQube: ลบ project ของผู้เรียนที่ **Administration → Projects → Management** (หรือ `POST api/projects/bulk_delete`)

## Known Issues / Prerequisites สำหรับวันสอน

- SonarQube Community Build ใช้ **embedded H2** (มีแถบเตือนสีเหลืองบนทุกหน้า) — พอสำหรับอบรม แต่ upgrade version ไม่ได้; ถ้าต้องการเก็บข้อมูลยาว ใช้ PostgreSQL ตามเอกสาร SonarQube
- Elasticsearch ใน SonarQube ไม่ยอมเริ่มถ้า disk ว่าง < 10% ของ disk ทั้งหมด (เจอใน sandbox) — ทางแก้ชั่วคราวสำหรับเครื่องอบรม: `-e SONAR_SEARCH_JAVAADDITIONALOPTS="-Dcluster.routing.allocation.disk.threshold_enabled=false"` (ไม่ใช้กับ production)
- Linux: `vm.max_map_count` ต้อง ≥ 262144
- Screenshot ในเอกสารสอนมาจาก SonarQube Community Build **26.11** — version อื่นหน้าตาอาจต่าง (ชื่อ Profile, MQR mode, "Security Hotspots — Deprecated")
- ลำดับสำคัญ: baseline analysis **ก่อน** สร้าง branch ของ workshop (New Code ใช้วันที่ใน git blame)
