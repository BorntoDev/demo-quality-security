# Case 4 — GitLab CI: ให้ GitLab สแกนให้ทุก MR

**ทำอะไร** — Case 1 และ Case 3 เรารัน Semgrep และ Trivy เองในเครื่อง Case นี้เอาคำสั่งเดียวกันไปใส่ในไฟล์ `.gitlab-ci.yml`
ให้ GitLab รันเองทุกครั้งที่ Push หรือเปิด MR แล้วดูว่า Pipeline ไม่ผ่าน → ปุ่ม Merge ถูก Block → แก้ → ผ่าน

ผู้สอน Demo ใน GitLab Project ของตัวเอง ผู้เรียนดูตาม

**ยังไม่เคยรันบน GitLab จริง** — ลองรันใน Project ของผู้สอนก่อนวันสอน 1 รอบ

## 1. Setup GitLab (ทำครั้งเดียว)

1. สร้าง Project เปล่าบน GitLab (Free ก็พอ)
2. ส่งโค้ดขึ้น GitLab:

   ```bash
   git remote add gitlab <URL ของ Project บน GitLab>
   git push gitlab main
   ```

   ใน `main` ยังไม่มี `.gitlab-ci.yml` จึงยังไม่มี Pipeline เกิดขึ้น

3. เช็กว่ามี Runner: Settings → CI/CD → Runners
   - ใช้ Runner ของ GitLab.com: เปิด Instance runners · บัญชีอาจต้องยืนยันตัวตนก่อน และแบบ Free มีโควต้านาทีต่อเดือน
   - หรือติดตั้ง Runner บนเครื่องผู้สอน (Docker executor) ไม่นับโควต้า
4. เปิด Settings → Merge requests → Merge checks → **Pipelines must succeed**
   ถ้าไม่เปิด Pipeline ไม่ผ่านก็ยัง Merge ได้

## 2. อ่านไฟล์ `.gitlab-ci.yml`

ไฟล์อยู่ที่ [`pipelines/gitlab-ci.yml`](pipelines/gitlab-ci.yml):

```yaml
stages:
  - security

semgrep:
  stage: security
  image: semgrep/semgrep:1.187.0
  script:
    - semgrep scan --config p/default
      --config training/module-07/security/semgrep/rms-rules.yml
      --error apps

trivy:
  stage: security
  image:
    name: aquasec/trivy:0.77.0
    entrypoint: [""]
  script:
    - trivy fs --scanners vuln --severity HIGH,CRITICAL --exit-code 1 .
```

| ส่วน | หมายถึง |
|---|---|
| `stages` | ลำดับขั้นของ Pipeline ไฟล์นี้มีขั้นเดียวคือ `security` |
| `semgrep`, `trivy` | ชื่อ Job · Job ที่อยู่ Stage เดียวกันรันพร้อมกัน |
| `image` | Docker Image ที่ Runner ใช้รัน Job นี้ มี Semgrep / Trivy ติดตั้งไว้แล้ว |
| `script` | คำสั่งที่รัน · คำสั่งเดียวกับ Case 1 และ Case 3 (คำสั่ง semgrep ยาว จึงแบ่งเป็น 3 บรรทัด GitLab ต่อให้เป็นบรรทัดเดียว) |
| `--error`, `--exit-code 1` | เจอปัญหาแล้วคำสั่งจบด้วย exit code 1 → Job ไม่ผ่าน |

**ทำไมไม่มี ZAP** — ZAP ต้องยิงเว็บ RMS ที่รันอยู่ Runner ต้องเปิด RMS ทั้งระบบ (web, api, database) ก่อนสแกน
และต้องสแกนเฉพาะระบบที่ได้รับอนุญาต ในคอร์สนี้จึงรัน ZAP เองแบบ Case 2

## 3. สร้าง Branch แล้วเปิด MR

```bash
git switch -c demo/m07-ci
cp training/module-07/pipelines/gitlab-ci.yml .gitlab-ci.yml
git add .gitlab-ci.yml
git commit -m "ci: run Semgrep and Trivy on every push"
git push -u gitlab demo/m07-ci
```

เปิด MR จาก `demo/m07-ci` เข้า `main` (ตอน Push GitLab จะแสดงลิงก์สร้าง MR ให้)

ผลที่ควรเห็น:

- Pipeline เริ่มเอง มี Job `semgrep` และ `trivy`
- `semgrep` **ไม่ผ่าน**: เจอ 1 จุดแบบ Case 1
- `trivy` **ไม่ผ่าน**: เจอ `effect` HIGH แบบ Case 3
- ปุ่ม Merge ถูก Block

## 4. แก้แล้ว Push

ใส่เฉลยของ Case 1 และ Case 3:

```bash
git apply training/module-07/workshop/patches/fix-sast-triage-false-positive.patch
git apply training/module-07/workshop/patches/fix-sca-effect-override.patch
git commit -am "fix: triage the Semgrep finding and override effect"
git push
```

→ Pipeline ใหม่ผ่านทั้ง 2 Job → Merge ได้

ไม่นับเป็นการแก้: ลบ Job หรือใส่ `allow_failure: true`

## อ่านผลใน GitLab

| คำ | หมายถึง |
|---|---|
| Job ไม่ผ่าน (สีแดง) | คำสั่งใน Job จบด้วย exit code ที่ไม่ใช่ 0 |
| Pipeline ไม่ผ่าน | มี Job อย่างน้อย 1 ตัวไม่ผ่าน |
| Pipelines must succeed | ต้องเปิดเอง ถ้าไม่เปิด Pipeline ไม่ผ่านก็ยัง Merge ได้ |

## อ่านเพิ่ม: CI แบบเต็ม

[`pipelines/gitlab-ci.full.yml`](pipelines/gitlab-ci.full.yml) ใส่ lint, typecheck, test, SonarQube, Semgrep และ Trivy
เพื่อคุมทั้ง Quality และ Security แต่ใช้เวลานานกว่ามาก Lab นี้จึงเริ่มจาก Security ก่อน

SonarQube ต้องตั้ง CI/CD Variables ชื่อ `SONAR_HOST_URL` และ `SONAR_TOKEN` (Masked) ใน Settings → CI/CD ห้ามใส่ Token ในไฟล์
และ Runner ต้องเข้าถึง SonarQube ได้

## เฉลย / คืนค่า

- เฉลย: ขั้นที่ 4
- คืนค่า: `git switch main` แล้ว `git branch -D demo/m07-ci` · ปิด MR และลบ Branch บน GitLab

## ไม่มี GitLab หรือ Runner

```bash
training/module-07/scripts/run-local-pipeline.sh
```

รัน 2 Job เดียวกันในเครื่อง (ต้องมี Docker) ไม่มีหน้า MR และปุ่ม Merge ให้ดู

## ปัญหาที่เจอบ่อย

| อาการ | วิธีแก้ |
|---|---|
| Push แล้วไม่มี Pipeline | ไฟล์ต้องชื่อ `.gitlab-ci.yml` และอยู่ที่โฟลเดอร์บนสุดของ Repository |
| Job ค้าง `pending` | ยังไม่มี Runner — เปิด Instance runners หรือติดตั้ง Runner บนเครื่องผู้สอน |
| `semgrep` โหลด `p/default` ไม่ได้ | Runner ต้องออก Internet ไป semgrep.dev ได้ |
| `trivy` โหลดฐานข้อมูลช่องโหว่ไม่ได้ | Runner ต้องออก Internet ไป mirror.gcr.io ได้ |
