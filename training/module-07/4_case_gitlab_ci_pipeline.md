# Case 4 — GitLab CI: ให้ GitLab สแกนให้ทุก MR

**ทำอะไร** — Case 1 และ Case 3 เรารัน Semgrep และ Trivy เองในเครื่อง Case นี้เอาคำสั่งเดียวกันไปใส่ในไฟล์ `.gitlab-ci.yml`
ให้ GitLab รันเองทุกครั้งที่ Push หรือเปิด MR แล้วดูว่า Pipeline ไม่ผ่าน → ปุ่ม Merge ถูก Block → แก้ → ผ่าน

## 1. Setup GitLab (ทำครั้งเดียว)

### 1.1 สร้าง Project

1. ใน GitLab กด **New project** → **Create blank project** (GitLab Free ก็พอ)
2. ใส่ชื่อ Project และเลือก Visibility เป็น Private ได้ ช่องอื่นใช้ค่าเดิม แล้วกด **Create project**
3. copy URL ของ Project เช่น `https://gitlab.com/<group>/<project>.git`

### 1.2 สร้าง Token สำหรับ Push

ตอน Push ครั้งแรก Git จะถาม Username และ Password
ช่อง Password ไม่ใช่รหัสผ่านบัญชี ต้องใส่ **Personal Access Token**
เพราะ GitLab ไม่รับรหัสผ่านบัญชีตอน Push ผ่าน HTTPS ถ้า login ด้วย Google หรือเปิด 2FA ไว้

1. เปิด https://gitlab.com/-/user_settings/personal_access_tokens
   หรือคลิกรูปโปรไฟล์มุมบน → **Edit profile** → **Access** → **Personal access tokens**
2. กด **Generate token ⌄** ที่มุมขวาของกล่อง Personal access tokens → เลือก **Legacy token**
3. กรอกข้อมูล
   - **Token name:** เช่น `gitlab-push`
   - **Expiration date:** วันหมดอายุ เช่น หลังวันสอน
   - **Scopes:** ติ๊ก `write_repository`
4. กดสร้าง Token แล้ว **copy เก็บไว้ทันที**
   GitLab แสดง Token ให้ดูแค่ครั้งเดียว ถ้าปิดหน้าไปแล้วต้องสร้างใหม่
5. ดู Username ของ GitLab: คลิกรูปโปรไฟล์มุมบน จะเห็นชื่อที่ขึ้นต้นด้วย `@`
   ให้ใช้ชื่อนั้นโดยไม่ต้องมี `@` และไม่ใช่อีเมล

### 1.3 เปิด Allowed to force push

GitLab สร้าง README ไว้ใน `main` ให้แล้ว เราต้อง Push ทับด้วย `--force`
แต่ GitLab ไม่ให้ force push เข้า `main` ตั้งแต่แรก จึงต้องเปิดก่อน

1. ใน Project ไปที่ Settings → Repository → **Protected branches**
2. ที่แถว `main` เปิด **Allowed to force push**

ไม่ต้องกด Unprotect เพราะ `main` ต้องถูกป้องกันไว้ ทุกการแก้ไขจึงต้องผ่าน MR

### 1.4 ส่งโค้ดขึ้น GitLab

```bash
git remote add gitlab https://gitlab.com/<group>/<project>.git
git push --force gitlab main
```

Git จะถาม 2 ช่อง

- `Username`: Username ของ GitLab จากข้อ 1.2
- `Password`: วาง Token จากข้อ 1.2 ตอนวางจะไม่มีตัวอักษรขึ้นบนหน้าจอ กด Enter ได้เลย

เครื่องจะจำ Token ไว้ ครั้งต่อไปไม่ถามอีก (Mac เก็บไว้ใน Keychain)
บน Windows อาจมีหน้าต่าง Git Credential Manager ขึ้นมาให้ login ผ่าน Browser แทน ทำตามหน้าต่างนั้นได้เลย

Push เสร็จแล้วกลับไปที่ Settings → Repository → **Protected branches** แล้วปิด **Allowed to force push** ที่แถว `main` ตามเดิม

### 1.5 เปิด Pipelines must succeed

1. ใน Project ไปที่ Settings → **Merge requests**
2. ที่หัวข้อ **Merge checks** ติ๊ก **Pipelines must succeed**
3. เลื่อนลงล่างสุดแล้วกด **Save changes**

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

| ส่วน                       | หมายถึง                                                                                                                |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `stages`                   | ลำดับขั้นของ Pipeline ไฟล์นี้มีขั้นเดียวคือ `security`                                                                 |
| `semgrep`, `trivy`         | ชื่อ Job · Job ที่อยู่ Stage เดียวกันรันพร้อมกัน                                                                       |
| `image`                    | Docker Image ที่ Runner ใช้รัน Job นี้ มี Semgrep / Trivy ติดตั้งไว้แล้ว                                               |
| `entrypoint: [""]`         | Image ของ Trivy ตั้งให้รันโปรแกรม `trivy` ก่อนทุกครั้งที่ Container เริ่ม คำสั่งใน `script` ของ GitLab เลยถูกส่งไปให้ `trivy` แทน แล้วพัง · `[""]` คือไม่ต้องรันโปรแกรมไหนก่อน GitLab จึงรัน `script` ได้ตามปกติ · Image ของ Semgrep ไม่ได้ตั้งไว้ จึงไม่ต้องใส่ |
| `script`                   | คำสั่งที่รัน · คำสั่งเดียวกับ Case 1 และ Case 3 (คำสั่ง semgrep ยาว จึงแบ่งเป็น 3 บรรทัด GitLab ต่อให้เป็นบรรทัดเดียว) |
| `--error`, `--exit-code 1` | เจอปัญหาแล้วคำสั่งจบด้วย exit code 1 → Job ไม่ผ่าน                                                                     |

**ทำไมไม่มี ZAP** — ZAP ต้องยิงเว็บ RMS ที่รันอยู่ Runner ต้องเปิด RMS ทั้งระบบ (web, api, database) ก่อนสแกน
และต้องสแกนเฉพาะระบบที่ได้รับอนุญาต

## 3. สร้าง Branch แล้วเปิด MR

```bash
git switch -c demo/m07-ci
cp training/module-07/pipelines/gitlab-ci.yml .gitlab-ci.yml
git add .gitlab-ci.yml
git commit -m "ci: run Semgrep and Trivy on every push"
git push -u gitlab demo/m07-ci
```

เปิด MR จาก `demo/m07-ci` เข้า `main`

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

| คำ                     | หมายถึง                                                |
| ---------------------- | ------------------------------------------------------ |
| Job ไม่ผ่าน (สีแดง)    | คำสั่งใน Job จบด้วย exit code ที่ไม่ใช่ 0              |
| Pipeline ไม่ผ่าน       | มี Job อย่างน้อย 1 ตัวไม่ผ่าน                          |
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

| อาการ                                                 | วิธีแก้                                                                                                                                        |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `git push` ขึ้น `HTTP Basic: Access denied`           | เครื่องส่งรหัสเก่าที่จำไว้ ลบด้วย `printf "protocol=https\nhost=gitlab.com\n\n" \| git credential reject` แล้ว Push ใหม่และใส่ Token (ข้อ 1.2) |
| Push แล้วไม่มี Pipeline                               | ไฟล์ต้องชื่อ `.gitlab-ci.yml` และอยู่ที่โฟลเดอร์บนสุดของ Repository                                                                            |
| Pipeline ไม่ผ่านทันที ขึ้นว่า user not being verified | บัญชียังไม่ได้ยืนยันตัวตน — ยืนยันด้วยเบอร์โทรที่ https://gitlab.com/-/identity_verification แล้วกด Retry                                      |
| Job ค้าง `pending`                                    | Settings → CI/CD → Runners → แท็บ Instance เช็กว่าสวิตช์ Turn on instance runners for this project เปิดอยู่                                    |
| `semgrep` โหลด `p/default` ไม่ได้                     | Runner ต้องออก Internet ไป semgrep.dev ได้                                                                                                     |
| `trivy` โหลดฐานข้อมูลช่องโหว่ไม่ได้                   | Runner ต้องออก Internet ไป mirror.gcr.io ได้                                                                                                   |
