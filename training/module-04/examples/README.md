# Code Smell Examples — Before / After Refactoring (Module 4.1)

Project เล็ก ๆ แยกจาก Application หลัก (เหมือน `training/module-03/refactoring-demo/`)
โค้ดใน `apps/` เขียนให้สะอาดไว้แล้วจึงไม่มี smell ที่ชัดพอจะสอน — ตัวอย่าง **Before** ที่นี่ตั้งใจเขียนให้มี smell และ **ไม่ถูก import เข้า Application**

```bash
cd training/module-04/examples
npm install
npm test          # 3 files, 40 passed (20 tests × 2 versions)
npm run typecheck # tsc --noEmit (strict)
npm run test:cov  # coverage/lcov.info (ใช้กับ SonarQube ได้)
```

> **Verified** ใน cloud sandbox ของการเตรียมงาน (Node 24, Vitest 4.1.12): `40 passed`, `tsc` ผ่าน

## ตัวอย่าง

| โฟลเดอร์ | Scenario (RMS) | Smell ใน `before` | Refactoring ใน `after` |
|---|---|---|---|
| [`src/01-review-sla/`](src/01-review-sla/) | รายงาน SLA: Admin ต้อง review ภายใน 48 ชม. | Long Method, Magic Number (`172800000`), Deeply Nested Condition, Unclear Naming (`a`, `b`, `t`, `d`), High Complexity | Named constants, intention-revealing names, guard clauses, ฟังก์ชันเล็กทีละเรื่อง |
| [`src/02-csv-export/`](src/02-csv-export/) | Export คำร้องเป็น CSV (User / Admin) | Duplicated Code (escape + format ซ้ำ 2 ฟังก์ชัน) | DRY: นิยาม column ครั้งเดียว + `escapeCsvField()` จุดเดียว |
| [`src/03-god-class/`](src/03-god-class/) | Workflow ส่ง / อนุมัติ / ปฏิเสธคำร้อง | God Class (`RequestManager` ทำทุกอย่าง), approve/reject ซ้ำกัน | แยกตาม Responsibility: rules, permissions, store, mailer, service — โครงเดียวกับ `apps/api/src/requests/` |

ทุกตัวอย่างมีไฟล์ `types.ts` = **Public contract** ที่ทั้งสองเวอร์ชันต้องทำตาม

## ทำไม Test ชุดเดียวรันได้กับทั้งสองเวอร์ชัน

```ts
describe.each([
  ['before', before],
  ['after', after],
])('buildSlaReport — %s', (_version, buildSlaReport) => { /* same tests */ });
```

Test เรียกเฉพาะ public function / interface (`buildSlaReport()`, `exportMyRequestsCsv()`, `RequestWorkflow`) และตรวจ **ผลลัพธ์ที่ผู้ใช้เห็น**
ไม่ spy private method ไม่ตรวจว่า class ไหนทำงาน — จึงแยก God Class เป็น 5 ส่วนได้โดยไม่ต้องแก้ Test เลย
นี่คือหลัก **Test Behavior, Not Implementation Detail** จาก Module 3 (ดู anti-pattern ที่ `training/module-03/refactoring-demo/src/implementation-detail.test.tsx`)

ลองพิสูจน์ว่า Test จับการเปลี่ยนพฤติกรรมได้จริง: แก้ `if (waitedHours >= REVIEW_SLA_HOURS)` ใน `01-review-sla/after.ts` เป็น `>` แล้ว `npm test` → 1 failed (boundary 48 ชม.) — **Verified**

## ขั้นตอน Refactor ที่แนะนำ (Refactoring with Confidence)

1. รัน Test ให้เขียวก่อนเริ่ม (ถ้ายังไม่มี Test — เขียน characterization test ก่อน)
2. เปลี่ยนทีละขั้นเล็ก ๆ: Rename → Extract Constant → Extract Function → Replace Nested If with Guard Clause → Move to own module
3. รัน Test หลังทุกขั้น — แดงเมื่อไร ย้อนขั้นล่าสุด
4. Commit แยกระหว่าง "refactor (ไม่เปลี่ยนพฤติกรรม)" กับ "feature / bug fix"

## SonarQube เห็นอะไรบ้าง (Verified — SonarQube Community Build 26.11, cloud sandbox)

วิเคราะห์เป็น project `rms-m04-examples` (คำสั่งด้านล่าง) — ผลขึ้นกับ **Quality Profile**

| | Sonar way core (default) | Sonar way extended |
|---|---|---|
| Issues ทั้งหมด | 0 | 6 |
| `01-review-sla/before.ts` | — | `typescript:S3776` Cognitive Complexity **32** (เกิน 15) |
| `02-csv-export/before.ts` | — | `typescript:S7781` ใช้ `replaceAll()` × 5 จุด (โค้ดซ้ำ → issue ซ้ำ) |

| Metric (เหมือนกันทุก Profile) | Before | After |
|---|---|---|
| Cognitive Complexity — SLA | 32 | 4 |
| Cognitive Complexity — God Class | 30 (ไฟล์เดียว) | สูงสุด 10 (`request-service.ts`) |
| Duplicated lines — God Class | 22 (2 blocks: approve/reject) | 0 |
| Duplicated lines — CSV export | 0 (copy ไม่ยาวพอเกณฑ์ CPD) | 0 |

สิ่งที่ SonarQube **ไม่** บอก (ต้องใช้คน Review): ชื่อตัวแปรไม่สื่อความหมาย, Magic Number (`S109` มีแต่ไม่อยู่ใน built-in profile ใด), God Class / Separation of Concerns, Duplicated Code ที่สั้นกว่าเกณฑ์ CPD

```bash
# ต้องมี SonarQube + token และ SONAR_HOST_URL ตาม training/module-04/README.md และรัน npm run test:cov ก่อน
cd training/module-04/examples
docker run --rm $SCANNER_NETWORK -v "$PWD:$PWD" -w "$PWD" \
  -e SONAR_HOST_URL -e SONAR_TOKEN sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0 \
  -Dsonar.projectKey=rms-m04-examples -Dsonar.sources=src -Dsonar.tests=src \
  -Dsonar.test.inclusions='src/**/*.test.ts' -Dsonar.exclusions='src/**/*.test.ts' \
  -Dsonar.javascript.lcov.reportPaths=coverage/lcov.info
```

เปลี่ยน Profile ของ project ที่ **Project Settings → Quality Profiles** (หรือ Web API `api/qualityprofiles/add_project`) แล้ววิเคราะห์ใหม่
