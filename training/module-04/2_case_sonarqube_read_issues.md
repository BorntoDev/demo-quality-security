# Case 2 — SonarQube: Scan RMS ในเครื่องตัวเองแล้วอ่านผล (4.2 SonarQube)

**ทดสอบ / ทำอะไร:** ทุกคนเปิด SonarQube ในเครื่องตัวเอง → รัน Test เก็บ Report → Scan ทั้ง RMS จาก Root ของ Repo → อ่านหน้า Summary (เกรด A–E) แล้วเปิด Issue `typescript:S8786` มา Triage — ผู้สอนทำไปพร้อมกันบนจอ

**ไฟล์:**
- `sonar-project.properties` (root) — config ของทั้ง RMS: projectKey `request-management-system`, path ของ Coverage (`lcov.info`) และ ESLint report
- `apps/web/src/features/auth/validation.ts` — `EMAIL_PATTERN` (Issue `S8786` จุดที่ 1)
- `apps/web/src/lib/backend.ts` — `backendUrl()` (Issue `S8786` จุดที่ 2)

## เตรียมก่อนวันเรียน (แจ้งผู้เรียน)

| | ค่าที่ตรวจแล้ว |
|---|---|
| Server | **SonarQube Community Build 26.11.0.134175** — `sonarqube:26.11.0.134175-community` (embedded H2: ใช้อบรมเท่านั้น) |
| Scanner | `sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0` (SonarScanner CLI 8.5.0.16571) |
| Default | Quality Profile TS/JS **Sonar way core** · Quality Gate **Sonar way** |

```bash
# ติดตั้ง Docker Desktop (Linux: Docker Engine) · RAM ว่าง ~2 GB
docker pull sonarqube:26.11.0.134175-community
docker pull sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0
sudo sysctl -w vm.max_map_count=262144     # Linux เท่านั้น
npm run setup                              # ที่ Root: ติดตั้ง dependency ของ apps/api และ apps/web
```

Community Build **ไม่รองรับ** Dart/Flutter (ใช้ `flutter analyze`), Branch และ Merge Request analysis (scanner หยุดด้วย *"Developer Edition or above is required"*) — การต่อ GitLab CI อยู่ใน Module 7

## ลองทำ

1. **เปิด SonarQube** (เปิด Docker Desktop ก่อน รอจนขึ้น Running) — ทำตั้งแต่ต้น Module 4 พอถึง 4.2 Server จะพร้อมแล้ว
   ```bash
   docker run -d --name rms-sonarqube -p 9000:9000 sonarqube:26.11.0.134175-community
   ```
   รอ 1–2 นาที (http://localhost:9000/api/system/status เป็น `UP`) → เปิด http://localhost:9000 → Login `admin` / `admin` → ระบบบังคับตั้งรหัสใหม่
   อยากเก็บข้อมูลไว้แม้ลบ Container: เพิ่ม `-v rms-sonarqube-data:/opt/sonarqube/data -v rms-sonarqube-extensions:/opt/sonarqube/extensions`
2. **สร้าง Token ของตัวเอง** — http://localhost:9000 → My Account → Security → Generate Token แล้ว
   ```bash
   export SONAR_TOKEN=<your-token>   # ห้าม commit token · export อยู่แค่ Terminal นั้น
   ```
3. **รัน Test เก็บ Report** (ที่ Root ของ Repo) — SonarQube ไม่รัน Test เอง แค่อ่านไฟล์ Report
   ```bash
   (cd apps/api && npm run test:cov && npm run lint:report)
   (cd apps/web && npm run test:cov && npm run lint:report)
   ```
   ได้ `coverage/lcov.info` + `reports/eslint.json` ของแต่ละ App — ถ้าข้ามข้อนี้ Scan ยังรันได้ แต่ Coverage จะไม่ตรงกับผลด้านล่าง
4. **Scan** — ต้องรันที่ Root ของ Repo (โฟลเดอร์ที่มี `sonar-project.properties`)
   ```bash
   # Linux
   docker run --rm --network host -v "$PWD:$PWD" -w "$PWD" -e SONAR_HOST_URL=http://localhost:9000 -e SONAR_TOKEN sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0

   # macOS / Windows (WSL)
   docker run --rm -v "$PWD:$PWD" -w "$PWD" -e SONAR_HOST_URL=http://host.docker.internal:9000 -e SONAR_TOKEN sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0
   ```
   - ไม่ต้องใส่ `-Dsonar.projectKey` — Scanner อ่านจาก `sonar-project.properties` · ทุกคนใช้ Server ของตัวเองจึงไม่ชนกัน
   - ขึ้น `ERROR You must define the following mandatory properties: sonar.projectKey` (และ `Project root configuration file: NONE`) = รันผิดโฟลเดอร์ → `cd` กลับ Root แล้วรันใหม่
   - ต้อง Mount ด้วย **path เดิม** (`-v "$PWD:$PWD" -w "$PWD"`) — ถ้าใช้ `/usr/src` Scan ยังผ่าน แต่ Issue จาก ESLint (`reports/eslint.json` เก็บ absolute path) จะหายทั้งหมด
   - macOS (Apple Silicon): ต่อ Server ผ่าน `host.docker.internal` ได้ · ขึ้น `WARNING: The requested image's platform (linux/amd64) does not match ...` ไม่เป็นไร (image เป็น amd64 Docker จำลองให้) · Windows (WSL): ยังไม่ได้ทดสอบ
5. **ดูผล** — http://localhost:9000 → Project **Request Management System (Training)** → Summary → แท็บ Overall Code แล้วไล่อ่านทีละช่อง (ตาราง "ผลที่ควรเห็น") → แท็บ Issues → เปิด `S8786` → แท็บ *Where is the issue?* / *Why is this an issue?* / *How can I fix it?*
6. **ปิดเมื่อเลิกใช้**
   ```bash
   docker stop rms-sonarqube    # หยุด Server (ข้อมูลยังอยู่)
   docker start rms-sonarqube   # เปิดอีกครั้ง
   docker rm -f rms-sonarqube   # ลบทิ้ง (ข้อมูลหาย ถ้าไม่ได้ใส่ Volume)
   ```
   แล้วค่อยปิด Docker Desktop

## ผลที่ควรเห็น

หน้า Summary ของ RMS `main` (Overall Code) — 4.4k Lines of code (ไม่นับบรรทัดว่าง / Comment) จากทั้งหมด 5.3k บรรทัด

| ช่อง | วัดอะไร | ค่าของ RMS | เกรดคิดยังไง |
|---|---|---|---|
| Security | ช่องโหว่ที่ถูกโจมตีได้ | 0 issues · **A** | ตาม Issue ที่ร้ายแรงที่สุดที่ยังเปิด: ไม่มี (หรือแค่ Info) = A · Low = B · Medium = C · High = D · Blocker = E |
| Reliability | Bug ที่ทำให้ระบบทำงานผิด | 2 issues · **C** | เกณฑ์เดียวกับ Security — มี `S8786` ระดับ Medium 2 จุดจึงได้ C |
| Maintainability | Code ที่แก้ / ดูแลยาก | 0 issues · **A** | Technical Debt Ratio = เวลาแก้ ÷ เวลาเขียนใหม่ (30 นาที/บรรทัด): A ≤ 5% · B < 10% · C < 20% · D < 50% · E ≥ 50% |
| Accepted issues | Issue ที่ทีมเลือกไม่แก้ (ต้องเขียนเหตุผล) | 0 | ไม่มีเกรด |
| Coverage | % Code ที่ Test วิ่งผ่าน (บรรทัด + เงื่อนไข) — นำเข้าจาก lcov | 27.9% (972 lines to cover) | ไม่มีเกรด |
| Duplications | % บรรทัดที่ซ้ำ | 0.0% (5.3k lines) | ไม่มีเกรด |
| Security Hotspots | Code เสี่ยงที่ต้องให้คนรีวิว (ป้าย *Deprecated* = Sonar กำลังย้ายไปเป็น Security Issue) | 0 · **A** | ตาม % ที่รีวิวแล้ว: A ≥ 80% · B ≥ 70% · C ≥ 50% · D ≥ 30% · E < 30% |

Quality Gate **Sonar way** ตั้งเกณฑ์บน New Code: ไม่มี Issue ใหม่ · Hotspot รีวิวครบ · Coverage ≥ 80% · Duplications ≤ 3%

สถานะ Issue: **Open** → แก้แล้ว Scan ใหม่ SonarQube ปิดเอง · **Accepted** (ยอมรับความเสี่ยง ต้องเขียนเหตุผล) · **False positive** (Rule ตีความผิด)

## Triage `S8786` (Regex backtracking)

Rule เดียวกันเจอ 2 จุด แต่ตัดสินใจไม่เหมือนกัน — ต้องดูบริบท

| จุด | Input มาจาก | ตัดสินใจ |
|---|---|---|
| `EMAIL_PATTERN` ใน `validation.ts` (ฟอร์ม Login ฝั่ง Browser — API ตรวจซ้ำด้วย `@IsEmail`) | ผู้ใช้พิมพ์ | **แก้** |
| `backendUrl()` ใน `backend.ts` | `process.env.API_URL` ที่ทีมตั้งเอง หรือค่าคงที่ | **Accept** พร้อมเหตุผล หรือแก้ก็ได้ |

ทำไมช้า: `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` — ส่วนหลัง `@` กินจุดได้ Regex จึงลองทุกจุดเป็นตัวคั่น เวลาโตแบบกำลังสองตามความยาวข้อความ (วัดใน Node 22 กับ `a@` + จุด n ตัว + `@`: 10,000 ตัว 235 ms · 40,000 ตัว 2.2 วินาที) · `/\/+$/` ไม่ล็อกจุดเริ่ม จึงลองเริ่มจาก `/` ทุกตัว (40,000 ตัว ~1.1 วินาที)

วิธีแก้ (ถ้าผู้เรียนถาม):

```ts
// validation.ts — ห้ามส่วนก่อนจุดแรกของโดเมนมี '.' → จับคู่ได้ทางเดียว
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+\.[^\s@]+$/;

// backend.ts — ไม่ใช้ Regex
function trimTrailingSlashes(url: string): string {
  let end = url.length;
  while (end > 0 && url[end - 1] === '/') end--;
  return url.slice(0, end);
}
```

`EMAIL_PATTERN` ใหม่ให้ผลต่างจากเดิมเฉพาะเมื่อโดเมนขึ้นต้นด้วยจุด (เช่น `a@..com`) — เทียบกับข้อความสั้นทุกแบบ 349,524 ข้อความ · ยังไม่ได้ Scan ซ้ำเพื่อยืนยันว่า SonarQube ปิด Issue — ลองก่อนวันสอน

ลองทำเพิ่ม: แก้ `EMAIL_PATTERN` → รันข้อ 3 → Scan (ข้อ 4) ซ้ำ → ดูว่า Issue ปิดเองไหม และเกรด Reliability เปลี่ยนหรือไม่ (ยังเหลือ `backendUrl()` อีก 1 จุด) · คืนค่า: `git checkout -- apps/web/src/features/auth/validation.ts`
