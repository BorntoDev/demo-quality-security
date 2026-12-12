# Offline Classroom Kit — เตรียมเครื่องสำหรับห้องเรียนที่ไม่มี Internet

คอร์ส 2 วัน (14–15 ธ.ค. 2026) จัดที่ห้อง study room ของห้องสมุดมหาวิทยาลัย — **ไม่มี Wi-Fi สำหรับคนนอก** ผู้สอนมีแค่ phone hotspot
ซึ่งไม่พอให้ผู้เรียนทั้งห้อง `docker pull` / `npm ci` พร้อมกัน ดังนั้น **ทุกอย่างที่ Lab ทั้ง 8 Modules ต้องใช้ต้องอยู่ในเครื่องก่อนวันเรียน**
และต้องตรวจได้ว่าเครื่องพร้อมโดยไม่ต้องต่อเน็ต

| ไฟล์ | ใช้ทำอะไร |
|---|---|
| [`images.txt`](images.txt) | รายการ Docker image ทั้งหมด (tag ตรงตามไฟล์ของแต่ละ Module) + Module ที่ใช้ + ที่มา (file:line) |
| `prefetch.ps1` / `prefetch.sh` | **ต้องมี internet** — pull image, build image ของ RMS, `npm ci` ทุก package, Playwright chromium, `dotnet restore` + `dotnet tool restore`, `flutter precache` + `flutter pub get`, Trivy DB, Semgrep ruleset, npm cache สำหรับ container ของ Module 7 · รันซ้ำได้ (idempotent) · step ไหนพังก็ทำ step อื่นต่อ แล้วสรุปท้าย |
| `check-offline.ps1` / `check-offline.sh` | **ไม่เรียก network เลย** — ตรวจ image / volume / `node_modules` / Playwright browser / Flutter / .NET / k6 / trivy / semgrep / Docker / พื้นที่ดิสก์ แล้วพิมพ์ตาราง ✅ / ❌ / ⚠️ (exit code 1 ถ้ามี ❌) |
| `save-images.ps1` / `load-images.ps1` | ย้าย image ผ่าน USB drive ระหว่างเครื่อง (`docker save` / `docker load` + ตรวจ SHA-256) |

> Windows: `powershell -ExecutionPolicy Bypass -File training\offline\<script>.ps1` · Linux / macOS / WSL2: `bash training/offline/<script>.sh`
> สคริปต์ของ Module 7 (`training/module-07/scripts/*.sh`) ใช้ bash — บน Windows ให้ใช้ WSL2 ตาม instructor guide ของ Module 7
> (ถ้าจะรัน Lab ของ Module 7 ใน WSL2 ให้รัน `prefetch.sh` ใน WSL2 ด้วย เพราะ Trivy DB อยู่ที่ `~/.cache/trivy` ของ WSL)

---

## 1. Timeline

| เมื่อไร | ใคร | ทำอะไร |
|---|---|---|
| ก่อน 13 ธ.ค. | ผู้สอน | ส่ง checklist ข้อ 2.2 ให้ผู้เรียน · เตรียม USB drive (exFAT/NTFS, ≥ 32 GB) |
| ก่อน 13 ธ.ค. (ที่บ้าน/ที่ทำงาน มี internet) | ผู้เรียน | ติดตั้งเครื่องมือ → clone repo → `cp .env.example .env` → `prefetch` → `check-offline` |
| **13 ธ.ค. (มี internet)** | ผู้สอน | `prefetch` บนเครื่องผู้สอน → `save-images.ps1` ลง USB → **Rehearsal** (ข้อ 6) ปิด Wi-Fi แล้วรัน Lab หลักของทุก Module |
| 14 ธ.ค. เช้า ก่อนเริ่ม | ทุกคน | ปิด Wi-Fi → `check-offline` → คนที่มี ❌ ใช้ USB (`load-images.ps1`) หรือจับคู่กับเพื่อน |

---

## 2. Checklist

### 2.1 ผู้สอน (13 ธ.ค. ต้องมี internet)

- [ ] พื้นที่ว่างบนไดรฟ์ที่มี repo **และ** Docker data (ปกติคือ C:) ≥ 25 GB ก่อนเริ่ม (ดูข้อ 3) — *เครื่องที่ใช้เตรียม kit นี้เหลือ ~8.4 GB: โหลดครบไม่ได้ ต้องเคลียร์พื้นที่ก่อน*
- [ ] Docker Desktop: ≥ 4 CPU / 6 GB RAM (Module 8) · Linux: `sudo sysctl -w vm.max_map_count=262144` (SonarQube)
- [ ] มี `.env` ที่ root ของ repo (`cp .env.example .env`) — สคริปต์ไม่อ่าน/ไม่แก้ `.env`
- [ ] **Flutter 3.50.2 (Dart ≥ 3.14)** — `apps/mobile/pubspec.yaml` ต้องการ `sdk: ^3.14.0`; Flutter ที่เก่ากว่านี้ `flutter pub get` จะ fail
- [ ] .NET SDK 10.0.1xx ขึ้นไป (`training/dotnet/global.json`: `10.0.100`, `rollForward: latestFeature`)
- [ ] Node.js ≥ 24 (`engines` ใน `apps/api`, `apps/web`)
- [ ] `prefetch.ps1` (หรือ `.sh`) จนสรุปไม่มี `FAIL`
- [ ] `docker compose build` ล่าสุดหลังแก้โค้ดครั้งสุดท้าย (prefetch ทำให้) — **วันเรียน build ใหม่ไม่ได้** (ข้อ 5)
- [ ] `save-images.ps1 -Destination <USB>\rms-images -Compress` (ข้อ 4)
- [ ] SonarQube: สร้าง token สำหรับผู้เรียนไว้ก่อน (Module 4 / 7)
- [ ] Rehearsal ข้อ 6 ครบทุก Module **โดยปิด Wi-Fi จริง**
- [ ] Module 7 Case 5 (GitLab CI): เลือกวิธีล่วงหน้า — demo บน GitLab.com ผ่าน hotspot ของผู้สอน หรือใช้ local fallback (`run-local-pipeline.sh`) อย่างเดียว (ข้อ 5)
- [ ] เก็บผลสแกนสำรองไว้ใน `training/module-07/security-reports/` (มีอยู่แล้ว) เผื่อ scanner ใช้ไม่ได้

### 2.2 ผู้เรียน (ทำให้เสร็จก่อนวันเรียน ด้วย internet ของตัวเอง)

- [ ] ติดตั้ง: Git, Docker Desktop (≥ 4 CPU / 6 GB), Node.js 24, Flutter 3.50.2, .NET SDK 10, (ไม่บังคับ) Bruno หรือ Postman, k6
- [ ] พื้นที่ว่าง ≥ 25 GB
- [ ] Clone repo → `cp .env.example .env`
- [ ] รัน `prefetch` จนไม่มี `FAIL` (ใช้เวลาและ data หลาย GB — **ห้ามรอทำที่ห้องเรียน**)
- [ ] ปิด Wi-Fi แล้วรัน `check-offline` → ต้องไม่มี ❌ · capture หน้าจอผลมาด้วย
- [ ] Mac ชิป Apple Silicon: ต้อง prefetch เอง (image บน USB ของผู้สอนเป็น `linux/amd64`)

---

## 3. พื้นที่ดิสก์ที่ต้องใช้

ขนาดจาก `docker image inspect` บนเครื่องผู้เตรียม kit (10 ธ.ค. 2026, `linux/amd64`) — "unknown" = ไม่มี image นี้ในเครื่องจึงวัดไม่ได้
(ตัวเลขในวงเล็บมาจาก `training/module-07/instructor-guide.md:39-41` ไม่ได้วัดเอง) · image หลายตัวใช้ layer ร่วมกัน (เช่น `rms-*` ต่อจาก `node:24-alpine`) พื้นที่จริงจึงน้อยกว่าผลรวมเล็กน้อย

| Image | Module | ขนาด |
|---|---|---|
| `postgres:18-alpine` | ทุก Module, M7 | 448 MB |
| `node:24-alpine` | ทุก Module (base), M7 | 244 MB |
| `rms-api:local` *(build)* | ทุก Module | 840 MB |
| `rms-web:local` *(build)* | ทุก Module | 300 MB |
| `rms-api-tools:local` *(build)* | ทุก Module (seed), M8 | 1,285 MB |
| `docker/dockerfile:1` *(best-effort)* | rebuild API | unknown |
| `sonarqube:26.11.0.134175-community` | M4, M7 | 2,498 MB |
| `sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0` | M4 | 1,443 MB |
| `sonarsource/sonar-scanner-cli:12.5` | M7 | unknown (1.4 GB — น่าจะเป็น image เดียวกับบรรทัดบน ถ้า digest ตรงกันจะไม่กินที่เพิ่ม) |
| `bkimminich/juice-shop:v20.5.0` | M6 | 526 MB |
| `semgrep/semgrep:1.187.0` | M7 | unknown (~1.6 GB) |
| `aquasec/trivy:0.77.0` | M7 | unknown (~276 MB) |
| `zaproxy/zap-stable:2.17.1` | M7 | unknown (~3.5 GB) |
| `grafana/k6:2.4.0` | M8 | unknown |
| `nginx:1.29-alpine` | M8 | unknown |

| อื่น ๆ | ขนาด |
|---|---|
| วัดได้แล้ว (8 images) | ~7.6 GB |
| ยังไม่มีในเครื่อง (ตามเอกสาร M7) | ~5.4 GB (+1.4 GB ถ้า scanner `12.5` เป็นคนละ digest) |
| Playwright chromium + chromium-headless-shell r1255 | 741 MB (วัดจาก `%LOCALAPPDATA%\ms-playwright`) |
| Trivy DB | 1.0 GB (วัดจาก cache ของ trivy native ในเครื่องนี้) · M7 guide ระบุ ~1.8 GB · ถ้าใช้ทั้ง Docker และ native จะมี 2 ชุด |
| `node_modules` 5 โฟลเดอร์, NuGet packages, Flutter precache + pub cache, Docker build cache | unknown |
| **รวมโดยประมาณ** | **~15–17 GB** + ส่วน unknown → เตรียมว่าง **≥ 25 GB** และเหลือ **≥ 10 GB** ในวันเรียน (SonarQube data, perf seed 100k rows, reports) |

ขนาดบน USB: `save-images.ps1 -Compress` ทดสอบแล้ว `node:24-alpine` 244 MB → 60 MB, `juice-shop:v20.5.0` 526 MB → 113 MB

---

## 4. แชร์ image ระหว่างเครื่องโดยไม่ใช้ internet (USB)

เครื่องต้นทาง (มี image ครบ — รัน `check-offline` ก่อน):

```powershell
powershell -ExecutionPolicy Bypass -File training\offline\save-images.ps1 -Destination E:\rms-images -Compress
# ได้ไฟล์ <image>.tar.gz ต่อ image + manifest.tsv + SHA256SUMS.txt + load-images.ps1 + images.txt
# รันซ้ำได้: image ที่ save แล้ว (image ID เดิม) จะ SKIP
# ถ้า docker save error "content digest ... not found" (containerd image store) → เพิ่ม -Platform linux/amd64
```

เครื่องปลายทาง (ไม่ต้องมี internet):

```powershell
powershell -ExecutionPolicy Bypass -File E:\rms-images\load-images.ps1          # ตรวจ SHA-256 แล้ว docker load ทุกไฟล์ (มีอยู่แล้ว = SKIP)
powershell -ExecutionPolicy Bypass -File E:\rms-images\load-images.ps1 -Only zap,semgrep   # เฉพาะบาง image
```

```bash
# Linux / macOS (ไม่มี PowerShell)
cd /media/usb/rms-images && sha256sum -c SHA256SUMS.txt     # macOS: shasum -a 256 -c SHA256SUMS.txt
for f in *.tar *.tar.gz; do [ -e "$f" ] && docker load -i "$f"; done
```

ข้อควรรู้:

- ใช้ USB แบบ **exFAT / NTFS** (FAT32 รับไฟล์ > 4 GB ไม่ได้ — ZAP ~3.5 GB ก่อนบีบอัด)
- image บน USB เป็น architecture ของเครื่องต้นทาง (`linux/amd64`) — Mac Apple Silicon รันได้ผ่าน emulation แต่ช้ามาก (SonarQube, ZAP) ควร prefetch เอง
  หรือให้เครื่องต้นทาง `prefetch -Platform linux/arm64` แยก (ทับ tag เดิม — ทำบนเครื่องที่ไม่ได้ใช้สอน)
- ต่อ USB ทีละหลายเครื่องได้ แต่ `docker load` อ่านไฟล์ทั้งก้อน — ให้ copy โฟลเดอร์ลงเครื่องก่อนถ้า USB ช้า
- สิ่งที่ **ไม่อยู่ใน USB image**: `node_modules`, Playwright browser, NuGet, Flutter SDK/pub cache, Trivy DB — ถ้าจำเป็นต้องแชร์:
  - `node_modules` / Playwright / Flutter มี binary เฉพาะ OS → copy ได้เฉพาะเครื่อง **OS + CPU เดียวกัน** (copy ทั้งโฟลเดอร์ repo, `%LOCALAPPDATA%\ms-playwright` หรือ `~/.cache/ms-playwright`, โฟลเดอร์ Flutter SDK ทั้งก้อน + `%LOCALAPPDATA%\Pub\Cache` หรือ `~/.pub-cache`)
  - NuGet: copy `~/.nuget/packages/<id>/<version>` ของ package ใน `training/dotnet/Directory.Packages.props` และ `dotnet-tools.json` ไปไว้ที่ `~/.nuget/packages` ของปลายทาง (ข้าม OS ได้)
  - Trivy DB: copy โฟลเดอร์ `~/.cache/trivy/db` (ข้าม OS ได้)

---

## 5. วันเรียน (offline) — คำสั่งที่ต้องเปลี่ยน

| เรื่อง | ปกติ (มีเน็ต) | Offline |
|---|---|---|
| เปิดระบบ RMS | `docker compose up -d --build` | **`docker compose up -d`** (ห้าม `--build`: Dockerfile ใช้ `apk add`, `npm ci` และ `next build` ต้องดึง Google Fonts — build ไม่ผ่าน) แล้ว `docker compose run --rm api-tools npm run db:seed` |
| Web dev mode | `npm run dev` | ใช้ได้ — `next/font/google` โหลด Inter ไม่ได้จะใช้ fallback font (หน้าตาต่างนิดหน่อย) |
| Playwright (M3 Case 7) | `npx playwright install chromium` | ไม่ต้องติดตั้งซ้ำ — `cd apps/web && npm run test:e2e` |
| Flutter (M1–M3) | `flutter pub get` | `flutter pub get --offline` (หรือ `flutter test` ตรง ๆ) |
| .NET (M1–M2) | `dotnet restore` | `dotnet test training/dotnet/Rms.sln` ใช้ NuGet cache ได้เลย (ถ้าค้างที่ restore: `--no-restore`) · `dotnet tool run reportgenerator` |
| Semgrep (M7 Case 1) | `run-sast.sh` (ใช้ `p/default` จาก semgrep.dev) | `OFFLINE=1 training/module-07/scripts/run-sast.sh` (เฉพาะ RMS rules) หรือใช้สำเนา p/default ที่ prefetch โหลดไว้ — ดูคำสั่งด้านล่าง |
| Trivy (M7 Case 3) | `run-sca.sh` | `EXTRA_DOCKER_ARGS="-e TRIVY_SKIP_DB_UPDATE=true -e TRIVY_OFFLINE_SCAN=true" training/module-07/scripts/run-sca.sh` · native: `trivy fs --skip-db-update --offline-scan ...` (ไม่งั้น trivy จะพยายามอัปเดต DB ที่อายุเกิน ~1 วัน แล้ว fail) |
| ZAP (M7 Case 2) | `run-dast.sh` | เหมือนเดิม (สแกน localhost) — ZAP อาจเตือนว่าเช็กอัปเดตไม่ได้ ซ้อมให้เห็นก่อน |
| M7 security regression / local pipeline | `run-security-regression.sh`, `run-local-pipeline.sh` (ทำ `npm ci` ใน container) | ใช้ npm cache volume ที่ prefetch เตรียมไว้ — ดูคำสั่งด้านล่าง · job `web:build` **จะ FAIL** offline (Google Fonts) — บอกผู้เรียนว่าเป็นข้อจำกัดของห้อง ไม่ใช่ finding |
| M7 Case 5 GitLab CI | push ไป GitLab + Runner | ไม่มี GitLab ในห้อง → `run-local-pipeline.sh` หรือ `npx --offline gitlab-ci-local@4.76.1 --list` (ถ้า prefetch cache ไว้) · ผู้สอนอาจ demo GitLab.com ผ่าน hotspot (push เล็ก, runner ดึง image ฝั่ง GitLab) |
| M8 k6 | `k6 run ...` | เหมือนเดิม (k6 native หรือ alias Docker `grafana/k6:2.4.0` ใน `training/module-08/setup_install.md`) |
| M8 experiments | `docker build -t rms-api:pool-exp ...` | อาจ build ได้ถ้ามี build cache + `docker/dockerfile:1` — **ไม่รับประกัน** ต้องซ้อม · ถ้าไม่ได้ ให้ build ไว้ก่อนวันเรียน |

```bash
# Semgrep offline พร้อม p/default (สำเนาจาก prefetch) — รันจาก root ของ repo
docker run --rm -e SEMGREP_SEND_METRICS=off -e SEMGREP_ENABLE_VERSION_CHECK=0 -v "$PWD":/src -w /src semgrep/semgrep:1.187.0 \
  semgrep scan --config training/offline/cache/semgrep/p-default.yml --config training/module-07/security/semgrep/rms-rules.yml \
  --metrics=off --error --exclude node_modules --exclude coverage --exclude dist --exclude .next --exclude src/generated apps

# Module 7 container jobs offline (ใช้ npm/Prisma cache volume + ไม่อัปเดต Trivy DB)
export EXTRA_DOCKER_ARGS="-v rms-offline-npm-cache:/root/.npm -v rms-offline-prisma-cache:/root/.cache/prisma -e npm_config_prefer_offline=true -e TRIVY_SKIP_DB_UPDATE=true -e TRIVY_OFFLINE_SCAN=true"
TESTS=test/security training/module-07/scripts/run-security-regression.sh
OFFLINE=1 training/module-07/scripts/run-local-pipeline.sh       # คาดว่า web:build FAIL (Google Fonts), sast/sca FAIL ตาม finding จริง
```

```powershell
# Trivy offline จาก PowerShell (ไม่ใช้ WSL) — ใช้ DB ที่ prefetch.ps1 โหลดไว้ใน $HOME\.cache\trivy
docker run --rm -e TRIVY_SKIP_DB_UPDATE=true -e TRIVY_OFFLINE_SCAN=true -v "$HOME\.cache\trivy:/root/.cache/trivy" -v "${PWD}:/src" -w /src `
  aquasec/trivy:0.77.0 fs --scanners vuln --severity HIGH,CRITICAL --skip-dirs '**/node_modules' --exit-code 1 .
```

> คำสั่ง offline ของ Module 7 ข้างบน (cache volume, `TRIVY_*`, สำเนา p/default) **ยังไม่ได้ทดสอบจริงในเครื่องที่ปิดเน็ต** — ต้องผ่าน Rehearsal ข้อ 6 ก่อนใช้สอน

---

## 6. Rehearsal (13 ธ.ค.) — ปิด Wi-Fi แล้วรัน Lab หลักของทุก Module หนึ่งรอบ

1. ปิด Wi-Fi **และ** ถอดสาย LAN / ปิด hotspot (ให้แน่ใจว่าไม่มีเน็ตจริง: `curl -I https://registry.npmjs.org` ต้อง fail)
2. `check-offline` → ต้องไม่มี ❌
3. รันตามตาราง (จาก root ของ repo) แล้วจดเวลาที่ใช้ — อะไรที่พังให้แก้ตอนยังมีเน็ต แล้วซ้อมใหม่

| Module | Lab หลัก | คำสั่ง | ผลที่ต้องเห็น |
|---|---|---|---|
| ทุก Module | RMS stack | `docker compose up -d` → `docker compose run --rm api-tools npm run db:seed` → `curl http://localhost:4000/api/health` | `"status":"ok"` · เปิด http://localhost:3000 แล้ว login ได้ |
| M1 Unit Testing | unit tests | `cd apps/api && npm test` · `cd apps/web && npm test` · `cd apps/mobile && flutter test` · `dotnet test training/dotnet/Rms.sln` | ผ่านทั้งหมด (Flutter ต้องเป็น 3.50.x) |
| M2 DI / Mocking / Coverage | coverage | `cd apps/api && npm run test:cov` · `cd apps/web && npm run test:cov` · `cd apps/mobile && flutter test --coverage` · `cd training/module-02/examples && npm test` | มี `coverage/` |
| M3 Frontend & Mobile | RTL / Playwright / Flutter | `cd training/module-03/refactoring-demo && npm test` · `cd apps/web && npm run test:e2e` · `cd apps/mobile && flutter test integration_test/app_test.dart -d flutter-tester --dart-define=API_BASE_URL=http://127.0.0.1:4000/api` | `4 passed` (Playwright) |
| M4 Code Quality | SonarQube | `cd training/module-04/examples && npm test` · `docker run -d --name rms-sonarqube -p 9000:9000 sonarqube:26.11.0.134175-community` แล้วสแกนตาม `training/module-04/2_case_sonarqube_read_issues.md` | SonarQube เปิดได้ที่ :9000 (offline) และ analysis ขึ้น |
| M5 Threat Modeling | DFD / walkthrough | ใช้ RMS stack + เอกสารใน `training/module-05/` | เปิดระบบ / Swagger http://localhost:4000/api/docs ได้ |
| M6 Application Security | Juice Shop | `docker compose -f training/module-06/docker-compose.juice-shop.yml up -d` | http://127.0.0.1:3001 เปิดได้ |
| M7 DevSecOps | SAST / SCA / DAST / regression | คำสั่ง offline ในข้อ 5 + `training/module-07/scripts/run-dast.sh` | semgrep 1 finding, trivy `effect` HIGH, ZAP report, `SEC-*` tests ผ่าน |
| M8 Performance | k6 smoke + scaling | `k6 run performance/k6/smoke.js` · `REPLICAS=3 performance/bench/stack.sh up` | smoke ผ่าน · 3 replicas healthy หลัง nginx |

4. ปิดทุกอย่าง: `docker compose down`, `docker rm -f rms-sonarqube`, `docker compose -f training/module-06/docker-compose.juice-shop.yml down`, `performance/bench/stack.sh down`

---

## 7. สิ่งที่ยังไม่แน่นอน / TODO

- **GitLab Runner**: ไม่มี image/tag ของ `gitlab/gitlab-runner` ใน repo (Module 7 ต้องการแค่ "Runner แบบ Docker executor") และ Runner ต้องคุยกับ GitLab server ซึ่งไม่มีในห้อง — ใส่เป็นบรรทัด comment `TODO: pin` ใน `images.txt` ไว้; ถ้าจะใช้ self-managed runner ให้ pin tag แล้วเอา comment ออก
- `performance/k6/smoke.js:7` อ้าง `grafana/k6` โดยไม่มี tag — kit ใช้ `grafana/k6:2.4.0` ตาม `performance/bench/lib.sh:19` และ `training/module-08/setup_install.md`
- `debian:bookworm-slim` (job `mobile:*` ใน `gitlab-ci.reference.yml`) ไม่ได้ pull เพราะ job นั้นดาวน์โหลด Flutter จากเน็ตอยู่ดี
- Semgrep: endpoint `https://semgrep.dev/c/p/default` สำหรับสำเนา ruleset — ถ้าโหลดไม่ได้ prefetch จะแจ้ง WARN และให้ใช้ `OFFLINE=1`
- Postman ต้อง login (cloud) ถึงจะใช้ได้เต็มที่ — ห้องที่ไม่มีเน็ตแนะนำ Bruno (ทำงาน offline) หรือ Swagger UI / curl; repo ไม่มี collection ของทั้งสองตัว
- เครื่องที่ใช้เตรียม kit: Flutter 3.47.9 / Dart 3.13.7 (ต้อง 3.50.2) และพื้นที่ว่าง ~8.4 GB — ยังไม่พร้อม (ไม่ได้อัปเกรด/ไม่ได้ดาวน์โหลดตามข้อตกลง)
