# Case 4 — GitLab CI: ให้ GitLab สแกนให้ทุก MR

**ทำอะไร** — เอา Semgrep (Case 1) และ Trivy (Case 3) ไปใส่ใน Pipeline ของ GitLab ให้รันเองทุกครั้งที่ Push หรือเปิด MR
แล้วดูว่า Pipeline ไม่ผ่าน → ปุ่ม Merge ถูก Block → แก้ → ผ่าน

ผู้สอน Demo ใน GitLab Project ของตัวเอง ผู้เรียนดูตาม

**ยังไม่เคยรันบน GitLab จริง** — ลองรันใน Project ของผู้สอนก่อนวันสอน 1 รอบ

## 1. เตรียม (ทำครั้งเดียว)

1. สร้าง Project เปล่าบน GitLab (Free ก็พอ)
2. ส่งโค้ดขึ้น GitLab:

   ```bash
   git remote add gitlab <URL ของ Project บน GitLab>
   git push gitlab main
   ```

3. สร้าง Branch สำหรับ Workshop แล้ว Push:

   ```bash
   training/module-07/scripts/create-workshop-branch.sh
   git push -u gitlab workshop/m07-$(whoami)
   ```

   Script นี้คัดลอก `pipelines/gitlab-ci.starter.yml` ไปเป็น `.gitlab-ci.yml` ให้ → Pipeline แรกผ่าน (`api:lint`, `web:lint`, `api:unit`)

ถ้าใช้ Runner ของ GitLab.com บัญชีอาจต้องยืนยันตัวตนก่อน และแบบ Free มีโควต้านาทีต่อเดือน

## 2. ลองทำ

1. **ดูผล Test ใน GitLab** — ทำตามคอมเมนต์ `ลองทำ (Case 4, ขั้นที่ 1)` ใน `.gitlab-ci.yml`: เพิ่ม JUnit และ Coverage ให้ `api:unit`
   แล้วเพิ่ม `web:test` → Push → ดูแท็บ **Tests** และ Coverage ของ Job
2. **ใส่ Security Scan** — ทำตาม `ลองทำ (Case 4, ขั้นที่ 2)`: เพิ่ม `sast:semgrep` และ `sca:trivy` → Push → **ไม่ผ่าน**
   (Semgrep เจอ 1 จุดแบบ Case 1, Trivy เจอ `effect` แบบ Case 3)
3. **ให้ Pipeline ที่ไม่ผ่าน Block Merge** — Settings → Merge requests → Merge checks → เปิด **Pipelines must succeed**
   แล้วเปิด MR จาก Workshop Branch เข้า `main` → ปุ่ม Merge ถูก Block
4. **แก้แล้ว Push** — ใส่เฉลยของ Case 1 และ Case 3:

   ```bash
   git apply training/module-07/workshop/patches/fix-sast-triage-false-positive.patch
   git apply training/module-07/workshop/patches/fix-sca-effect-override.patch
   git commit -am "fix: triage the Semgrep finding and override effect"
   git push
   ```

   → Pipeline ผ่าน → Merge ได้

ไม่นับเป็นการแก้: ลบ Job หรือใส่ `allow_failure: true` ให้ `sast:semgrep` / `sca:trivy`

## อ่านผลใน GitLab

| คำ | หมายถึง |
|---|---|
| Job ไม่ผ่าน (สีแดง) | คำสั่งใน Job จบด้วย exit code ที่ไม่ใช่ 0 |
| Pipeline ไม่ผ่าน | มี Job อย่างน้อย 1 ตัวไม่ผ่าน |
| Pipelines must succeed | ต้องเปิดเอง ถ้าไม่เปิด Pipeline ไม่ผ่านก็ยัง Merge ได้ |

## เฉลย / คืนค่า

- เฉลยทั้งไฟล์: คัดลอก `training/module-07/pipelines/gitlab-ci.reference.yml` ทับ `.gitlab-ci.yml`
- คืนค่า: กลับไป `main` แล้วลบ Workshop Branch (`git switch main` แล้ว `git branch -D workshop/m07-$(whoami)`)

## ไม่มี GitLab หรือ Runner

```bash
training/module-07/scripts/run-local-pipeline.sh
```

รัน Job ชุดเดียวกับเฉลยในเครื่อง (ต้องมี Docker) ไม่มีหน้า MR และปุ่ม Merge ให้ดู

## ปัญหาที่เจอบ่อย

| อาการ | วิธีแก้ |
|---|---|
| Job ค้าง `pending` | ยังไม่มี Runner — เปิด Runner ของ GitLab หรือติดตั้ง Runner บนเครื่องผู้สอน |
| Pipeline เกิด 2 อันต่อการ Push | ตรวจว่าใช้ `.gitlab-ci.yml` ล่าสุด (`workflow:rules` กันไว้แล้ว) |
| `web:build`: Failed to fetch Inter from Google Fonts | Runner ต้องออก Internet ไป fonts.googleapis.com ได้ |
