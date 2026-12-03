# Workshop 4.4 — Merge Request Review: RMS-142 "Overdue requests for admins" (30 นาที)

## 1. Learning Objective

- Review Merge Request จริงของ RMS ตาม Requirement และ [Code Review Checklist](code-review-checklist.md)
- ใช้ผลของ Automated Analysis (ESLint, Test, SonarQube) แล้วใช้เวลาของคนกับสิ่งที่เครื่องมือตรวจไม่ได้
- เขียน Review Comment ที่มีป้าย **Blocking / Suggestion / Question / Nitpick** ([review-comments.md](review-comments.md))
- แก้ Code แล้วยืนยันด้วย Test + Analysis ก่อนตัดสินว่า MR พร้อม Merge

## 2. Prerequisites

> **เตรียมก่อนวันเรียน (สรุป):** Node 24 + `npm ci` ใน `apps/api` · PostgreSQL + `npm run db:seed` สำหรับ e2e · Token + `projectKey` ของตัวเองจากผู้สอน (`rms-m04-<ชื่อ>`) · วิเคราะห์ Baseline **ก่อน** รัน Script · pull image ล่วงหน้า (`docker pull sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0`)

- [ ] Clone RMS (branch ที่ผู้สอนให้ ซึ่งมี `training/module-04/`) และติดตั้ง dependency แล้ว: `cd apps/api && npm ci` (Node 24)
- [ ] PostgreSQL + demo seed สำหรับ e2e test: `docker compose up -d postgres` และ `npm run db:seed` (ใน `apps/api`, ใช้ `.env` จาก `.env.example`)
- [ ] Working tree สะอาด (`git status` ไม่มีไฟล์ค้าง) และอยู่บน branch ที่ clone มา
- [ ] (ถ้ามี) GitLab project ของตัวเองที่ push ได้ — **ไม่มีก็ทำได้** ด้วย Local Fallback
- [ ] (ถ้ามี) SonarQube ของผู้สอน: URL + **token ของตัวเอง** + `projectKey` ของตัวเอง เช่น `rms-m04-<ชื่อ>` — **ต้องวิเคราะห์ branch ที่ clone มาเป็น baseline (version 1.0.0) ก่อนรัน Script** ([README](README.md#5-clean-as-you-code--วิธีทำซ้ำ-verified))
- [ ] (ถ้าจะ scan เอง) `docker pull sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0` ไว้ล่วงหน้า (~1.4 GB)

## 3. Scenario

ทีม RMS ได้รับ Story **RMS-142** — Admin อยากเห็นคำร้องที่รอนานเกิน N วัน เพื่อ review ก่อน
เพื่อนร่วมทีมส่ง MR มาแล้ว (เขาต้องใช้ใน Demo วันศุกร์) — คุณเป็น Reviewer
อ่าน Requirement ฉบับเต็มที่ [`workshop/requirement.md`](workshop/requirement.md) (เกณฑ์ที่ใช้ตัดสิน MR)

สรุป Acceptance Criteria: `GET /api/requests/overdue?days=N` · เฉพาะ **PENDING** ที่สร้าง ≥ N วันก่อน · `days` 1–30 (default 3) ผิด → **400** · เรียงเก่าสุดก่อน ไม่เกิน **50** รายการ · **ADMIN เท่านั้น** (USER → 403) · ใช้ `RequestResponseDto` · เร็วพอกับข้อมูล 10,000 รายการ · มี Test และ Quality Gate ผ่าน

## 4. Starter Code / Configuration

| ไฟล์ | หน้าที่ |
|---|---|
| `workshop/start-workshop.sh` | สร้าง branch `workshop/m04-overdue-requests` = HEAD + commit ของ MR (ไม่ push อะไร) |
| `workshop/overdue-requests.starter.patch` | การเปลี่ยนแปลงของ MR (3 ไฟล์ใน `apps/api/src/requests/`, +26 บรรทัด) |
| `workshop/mr-description.md` | MR description ที่ผู้เขียนกรอกตาม `.gitlab/merge_request_templates/Default.md` |
| `workshop/requirement.md` | Requirement RMS-142 |

```bash
# รันบน branch ที่ clone มา (branch ที่มี training/module-04/) — ไม่ต้องสลับไป main
bash training/module-04/workshop/start-workshop.sh          # สร้าง branch workshop/m04-overdue-requests + commit ของ MR
git diff HEAD~1                                             # diff ของ MR (หรือ git show HEAD)
```

## 5. Instructions

ทำเป็นคู่ (Pair review) — เวลาในวงเล็บเป็นเวลาแนะนำ

1. **เปิด Merge Request (3 นาที)**
   - *GitLab Free* (Not verified on GitLab): `git push -u origin workshop/m04-overdue-requests` → **Create merge request** → Target = branch ที่ clone มา → Template `Default` → วางข้อความจาก `workshop/mr-description.md` → **Create merge request**
   - *Local Fallback*: `git diff HEAD~1` หรือ `git show HEAD` (MR มี commit เดียว) หรือเปิดใน IDE (VS Code: Timeline / GitLens ของ commit ล่าสุด; JetBrains: *Git → Log* → เลือก commit) และเปิด `workshop/mr-description.md` คู่กัน
2. **อ่าน Requirement และ Code Changes (4 นาที)** — อ่าน `requirement.md` ก่อน diff · จด Acceptance Criteria ทีละข้อแล้วหาว่าโค้ดตรงไหนทำข้อนั้น · ตรวจว่า checkbox ใน MR description เป็นจริงไหม
3. **ตรวจผล Test และ SonarQube (4 นาที)**
   ```bash
   cd apps/api
   npm run typecheck && npm test        # ผ่านหรือไม่? มี test ของ feature ใหม่ไหม?
   npm run lint                         # ผลเป็นอย่างไร?
   npm run test:cov && npm run lint:report
   # SonarQube (ถ้ามี; ตั้ง SONAR_HOST_URL / SONAR_TOKEN / SCANNER_NETWORK ตาม README) — version 1.1.0, projectKey ของตัวเอง แล้วดูแท็บ New Code
   cd ../.. && docker run --rm $SCANNER_NETWORK -v "$PWD:$PWD" -w "$PWD" -e SONAR_HOST_URL -e SONAR_TOKEN \
     sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0 -Dsonar.projectKey=rms-m04-<ชื่อ> -Dsonar.projectVersion=1.1.0
   ```
   จดว่า **เครื่องมือ** เจออะไร และ Quality Gate ผลเป็นอย่างไร
4. **Review ตาม Checklist (6 นาที)** — ไล่ [code-review-checklist.md](code-review-checklist.md) หมวด 1–8 กับ diff · ทดลองเรียก API ได้ถ้าระบบรันอยู่ (เช่น login เป็น `user@example.com` แล้วเรียก `/api/requests/overdue`, ลอง `?days=abc`)
5. **เขียน Review Comment (5 นาที)** — อย่างน้อย 5 comments ครอบคลุม ≥ 4 หมวดของ checklist ทุก comment มีป้าย และบอก *ปัญหา → ผลกระทบ → ข้อเสนอ*
   - *GitLab*: comment บนบรรทัดใน **Changes** → **Start a review** → … → **Submit review**
   - *Local*: เขียนในไฟล์ `review-RMS-142.md` (อย่า commit) รูปแบบ `apps/api/src/requests/requests.service.ts:55 — [Blocking] …`
6. **แก้ Code (5 นาที)** — **เส้นทางหลัก (time-boxed):** สร้าง Reference Solution แล้วอ่าน diff เทียบกับ comment ของตัวเองว่าแก้ครบทุก Blocking ไหม
   ```bash
   bash training/module-04/workshop/start-workshop.sh --solution   # ต้องไม่มีไฟล์ค้าง (git stash ถ้าแก้อะไรไว้)
   git diff HEAD~1                                                 # diff ของการแก้ (8 ไฟล์ รวม test)
   ```
   - *Stretch (ถ้ามีเวลา / ทำต่อหลังเรียน):* แก้ Blocking อย่างน้อย 2 ข้อเองบน branch `workshop/m04-overdue-requests` พร้อม Test ที่พิสูจน์ว่าแก้แล้ว แล้วค่อยเทียบกับ Solution
7. **รัน Test และ Analysis อีกครั้ง (2 นาที)** — `npm run lint && npm test && npm run test:e2e` แล้ววิเคราะห์ SonarQube ซ้ำ (version 1.1.0 เดิม)
8. **ตรวจความพร้อมก่อน Merge (1 นาที)** — ใช้หมวด 10 ของ checklist: Blocking ถูกแก้ + thread resolve, Test/Lint/Quality Gate ผ่าน, Approve (GitLab Free: optional) → ตัดสินใจ *Merge / Request changes* พร้อมเหตุผล 1 ประโยค (**ไม่ต้อง merge จริง**)

## 6. Expected Result

- Comment ที่มีป้ายชัดเจน ≥ 5 ข้อ ครอบคลุมทั้งเรื่องที่ **เครื่องมือเจอ** และที่ **เครื่องมือไม่เจอ**
- อธิบายได้ว่าทำไม MR นี้ *ยังไม่พร้อม Merge* แม้ unit test เดิมผ่านทั้งหมด
- หลังแก้: lint ผ่าน, unit + e2e test ผ่าน, SonarQube Quality Gate **Passed** บน New Code

## 7. Verification Steps

```bash
cd apps/api
npm run typecheck && npm run lint        # ไม่มี error
npm test                                 # unit tests ผ่าน (Reference Solution: 5 files, 11 passed)
npm run test:e2e                         # ต้องมี PostgreSQL + seed (Reference Solution: 2 files, 10 passed)
```

ตรวจด้วยมือ (ถ้า API รันอยู่ที่ `http://localhost:4000`):

| Request | ต้องได้ |
|---|---|
| USER token → `GET /api/requests/overdue` | **403** |
| ADMIN → `GET /api/requests/overdue?days=abc` / `?days=0` / `?days=31` | **400** + `errors.days` |
| ADMIN → `GET /api/requests/overdue?days=1` | 200, ทุกรายการ `status: "PENDING"`, เรียงเก่า → ใหม่, ≤ 50 รายการ |

SonarQube: หน้า Summary ของ project คุณ → แท็บ **New Code** → Quality Gate **Passed**, New issues 0

## 8. Reference Solution

ดู [`solutions.md`](solutions.md) (เปิดหลังทำเสร็จ) หรือสร้าง branch เฉลย:

```bash
bash training/module-04/workshop/start-workshop.sh --solution
git diff workshop/m04-overdue-requests..workshop/m04-overdue-requests-solution   # หรือ git diff HEAD~1 บน branch solution
```

## 9. Troubleshooting

| อาการ | สาเหตุ / วิธีแก้ |
|---|---|
| `You have uncommitted changes` | `git stash` ก่อนรัน script |
| `Branch workshop/m04-overdue-requests already exists` | เริ่มใหม่: กลับไป branch ที่ clone มา (`git switch <branch ที่ clone มา>`) แล้ว `git branch -D workshop/m04-overdue-requests workshop/m04-overdue-requests-solution` |
| `The starter patch does not apply` | อยู่บน branch workshop อยู่แล้ว หรือแก้ไฟล์ใน `apps/api/src/requests/` ไปแล้ว → `git switch <branch ที่ clone มา>`; ตรวจด้วย `bash … start-workshop.sh --check` |
| e2e: `Can't reach database server` | เปิด PostgreSQL (`docker compose up -d postgres`) และตั้ง `DATABASE_URL` ใน `.env` |
| e2e: login ได้ 401 | ยังไม่ seed หรือ `SEED_DEMO_PASSWORD` ไม่ตรง → `npm run db:seed` |
| SonarQube New Code ว่าง / Quality Gate ผ่านทั้งที่มี issue | วิเคราะห์ baseline *หลัง* สร้าง branch → commit ของ MR เก่ากว่า baseline จึงไม่นับเป็น New Code: ลบ branch แล้วรัน script ใหม่ หรือใช้ `projectKey` ใหม่แล้วทำตามลำดับ |
| SonarQube Quality Gate *ไม่* fail เรื่อง coverage แม้ไม่มี test | กติกา small change: บรรทัดใหม่ที่ต้อง cover < 20 → เงื่อนไข coverage ถูกข้าม (แสดงข้อความบนหน้า Summary) — ต้องใช้คน Review |
| Scanner: `No input file found … No ESLint issues will be imported` | mount ไม่ตรง path → ใช้ `-v "$PWD:$PWD" -w "$PWD"` |
| Scanner: `Developer Edition or above is required` | ลบ `-Dsonar.branch.name` / `sonar.pullrequest.*` — Community Build วิเคราะห์ได้ branch เดียว |
| ไม่มี GitLab | ใช้ Local Fallback ทั้งหมด — ผลการเรียนรู้เหมือนกัน |
