# Case 4 — MR RMS-142: open it and read the automated checks (4.4 Merge Request Workshop, ตอนที่ 1)

**ทดสอบ / ทำอะไร:** เพื่อนร่วมทีมส่ง MR **RMS-142** "Overdue requests for admins" — สร้าง MR ใน clone ของตัวเอง อ่าน Requirement แล้วดูว่า **เครื่องมือ** (Lint, Test, SonarQube) บอกอะไรบ้าง ก่อนเริ่ม Review ด้วยคน (Case 5) · เห็น **Clean as You Code** จริง: Quality Gate ตัดสินเฉพาะ New Code

**ไฟล์:**
- `training/module-04/workshop/requirement.md` — Acceptance Criteria (เกณฑ์ตัดสิน MR)
- `training/module-04/workshop/mr-description.md` — คำอธิบาย MR ที่ผู้เขียนกรอกตาม `.gitlab/merge_request_templates/Default.md`
- `training/module-04/workshop/start-workshop.sh` + `overdue-requests.starter.patch` — สร้าง branch `workshop/m04-overdue-requests` (+26 บรรทัดใน `apps/api/src/requests/`)

**ต้องมีก่อน:** Node 24 + `npm ci` ใน `apps/api` · working tree สะอาด อยู่บน branch ที่ clone มา (มี `training/module-04/`) · (ถ้าจะ Scan) SonarQube + token + `projectKey` ของตัวเอง ตาม Case 2

**รัน:**
```bash
# 1) Baseline — ก่อนสร้าง MR (สำคัญ: New Code ดูจากวันที่ใน git blame)
(cd apps/api && npm run lint && npm test && npm run test:cov && npm run lint:report)
(cd apps/web && npm run test:cov && npm run lint:report)
docker run --rm $SCANNER_NETWORK -v "$PWD:$PWD" -w "$PWD" -e SONAR_HOST_URL -e SONAR_TOKEN \
  sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0 -Dsonar.projectKey=rms-m04-<ชื่อ> -Dsonar.projectVersion=1.0.0

# 2) สร้าง MR แล้วดู diff
bash training/module-04/workshop/start-workshop.sh
git show HEAD

# 3) เครื่องมือว่าอย่างไร
(cd apps/api && npm run typecheck && npm test; npm run lint)
(cd apps/api && npm run test:cov && npm run lint:report)
docker run … (เหมือนข้อ 1) -Dsonar.projectKey=rms-m04-<ชื่อ> -Dsonar.projectVersion=1.1.0
```

## ลองทำ

1. Baseline บน branch ที่ clone มา: `npm run lint` → **Pass** (ไม่มี error), SonarQube Summary → Quality Gate **Passed** (แท็บ Overall Code: Coverage 25.3% บน training branch, 2 issues `S8786` เดิม)
2. `bash training/module-04/workshop/start-workshop.sh` → `[ok] Created workshop/m04-overdue-requests from <branch> (1 commit, nothing pushed)`
3. เปิด MR
   - **GitLab Free** (ยังไม่ได้ทดสอบบน GitLab จริง): `git push -u origin workshop/m04-overdue-requests` → Create merge request → Template `Default` → วางข้อความจาก `workshop/mr-description.md`
   - **Local:** `git show HEAD` หรือดู commit ล่าสุดใน IDE คู่กับ `mr-description.md`
4. `npm run typecheck && npm test` ใน `apps/api` → **Pass** `Tests  10 passed (10)` — Test เดิมผ่าน แต่ *ไม่มี Test ของ Feature ใหม่*
5. `npm run lint` → **Fail**:
   ```text
   55:11  error  'limit' is assigned a value but never used  @typescript-eslint/no-unused-vars
   60:20  error  Expected '!==' and instead saw '!='         eqeqeq
   ✖ 2 problems (2 errors, 0 warnings)
   ```
6. Scan เป็น version **1.1.0** → Summary แท็บ **New Code** → Quality Gate **Failed**: `New issues 3` (ESLint `no-unused-vars`, ESLint `eqeqeq`, `typescript:S7773` "Prefer `Number.parseInt` over `parseInt`") · Coverage `0.0%` บน 11 New Lines to cover พร้อมข้อความ *"Some quality gate conditions on New Code were ignored because of the small number of New Lines"*
7. สังเกต: Issue เดิม 2 รายการใน Overall Code ไม่ทำให้ Gate fail — Gate ดูเฉพาะ 26 บรรทัดใหม่ของ MR (**Clean as You Code**)

## ผลที่ควรเห็น

| ตรวจ | Baseline (ก่อน MR) | MR RMS-142 |
|---|---|---|
| `npm run lint` | 0 problems | **2 errors** |
| `npm test` (API) | 10 passed | 10 passed |
| Quality Gate (New Code) | Passed | **Failed** — 3 new issues |
| Coverage on New Code | — | 0.0% (ถูกข้าม: New Lines to cover < 20) |

เอกสาร SonarQube: เงื่อนไข Coverage ถูกข้ามจนกว่า New Lines to cover จะถึง 20 (เปิด / ปิดได้เท่านั้น) — **MR เล็กที่ไม่มี Test จึงไม่ Fail เรื่อง Coverage** ต้องใช้คนถามหา Test (Case 5)

## เฉลย / คืนค่า

- เครื่องมือเจอ 3 เรื่อง (บรรทัด 55, 56, 60 ของ `requests.service.ts`) — ปัญหาที่เหลือต้องหาด้วยคนใน Case 5
- ถ้า New Code ว่าง / Gate ผ่านทั้งที่มี Issue: Baseline ถูกวิเคราะห์ *หลัง* สร้าง branch → `git switch <branch ที่ clone มา>`, `git branch -D workshop/m04-overdue-requests`, รัน script ใหม่ หรือใช้ `projectKey` ใหม่แล้วทำตามลำดับ
- คืนค่าทั้งหมด (หลัง Case 6): `git switch <branch ที่ clone มา>` แล้ว `git branch -D workshop/m04-overdue-requests workshop/m04-overdue-requests-fix workshop/m04-overdue-requests-solution`

> Verified ในการเตรียมงาน (cloud sandbox, SonarQube Community Build 26.11): ผลข้อ 1, 2, 4, 5, 6 ตามที่แสดง (fresh clone ของ training/m04) · ขั้นตอน GitLab ยังไม่ได้ทดสอบบน GitLab จริง
