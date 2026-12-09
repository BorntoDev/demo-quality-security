# Module 4 — Instructor Guide (ประมาณ 45 นาที)

> Verified = ทดสอบแล้วตามขั้นตอนในเอกสาร · ส่วนที่ยังไม่ได้ทดสอบระบุไว้ตรงจุดนั้น

## ลำดับการสอน

| เวลา | หัวข้อ | สิ่งที่ทำ | ใช้ |
|---|---|---|---|
| 0:00–0:15 | 4.1 Code Quality Fundamentals | Why → Clean Code → Smells → Tech Debt → Refactor ด้วย Test · **Demo** `examples/` | `1_case_refactoring_with_tests.md` |
| 0:15–0:40 | 4.2 SonarQube (Hands-on) | SonarQube คืออะไร → ทุกคนเปิด SonarQube ในเครื่องตัวเอง → Test + Report → Scan RMS → อ่าน Summary / เกรด A–E → Triage Issue | `2_case_sonarqube_read_issues.md` |
| 0:40–0:45 | 4.3 Code Review Checklist | เดิน Checklist เร็ว ๆ | `code-review-checklist.md` |

## เตรียมก่อนวันสอน

- [ ] `main` ของ repo ที่ผู้เรียน clone มี `training/module-04/` แล้ว
- [ ] แจ้งผู้เรียนก่อนวันเรียน: ติดตั้ง Docker Desktop (Linux: Docker Engine) · RAM ว่าง ~2 GB · `docker pull` 2 image ตาม [Case 2](2_case_sonarqube_read_issues.md) · Linux: `sudo sysctl -w vm.max_map_count=262144` · `npm run setup` ที่ Root
- [ ] `examples/`: `npm install && npm test` → 40 passed (ไม่ต้องใช้ database)
- [ ] ให้ผู้เรียนเปิด SonarQube ตั้งแต่ต้น Module 4 (start ~1–2 นาที) — พอถึง 4.2 Server พร้อมแล้ว
- [ ] ผู้สอน Scan `main` ไว้ล่วงหน้า (project `request-management-system`) — ใช้ทำไปพร้อมกันบนจอ และเป็น fallback ถ้าเครื่องผู้เรียนมีปัญหา
- [ ] ลองคำสั่ง Scan แบบ Windows (WSL) ก่อนวันสอน — ยังไม่ได้ทดสอบ

## 4.1 Code Quality Fundamentals (15 นาที)

1. **Why Code Quality? (2 นาที)** — "Code ที่ทำงานได้" vs "Code ที่มีคุณภาพ": ทั้ง `before.ts` และ `after.ts` ผ่าน Test ชุดเดียวกัน แต่ต้นทุนการแก้ครั้งต่อไปไม่เท่ากัน
2. **Clean Code Principles (3 นาที)** — Naming, Readability, SRP, SoC, DRY/KISS/YAGNI, Maintainability → ชี้ตัวอย่างจริงใน `apps/` (`apps/api/src/requests/`: Controller / Service / Repository, `request.rules.ts`, `review.ts`, `request.mapper.ts`)
3. **Common Code Smells (5 นาที)** — **Demo**: เปิด `examples/src/01-review-sla/before.ts` ให้ผู้เรียนนับ smell (30 วินาที) แล้วเปิด `after.ts`; โชว์ God Class (`03-god-class/before.ts` 161 บรรทัด vs `after/` 5 ไฟล์)
4. **Technical Debt (2 นาที)** — debt = ต้นทุนการแก้ในอนาคต; ไม่ใช่ทุก smell ต้องแก้ทันที — แก้เมื่อแตะโค้ดนั้น
5. **Refactoring with Confidence (3 นาที)** — **Demo**: `npm test` (40 passed) → แก้ `>=` เป็น `>` ใน `01-review-sla/after.ts` → 1 failed → แก้กลับ; ย้ำ "Test Behavior, Not Implementation Detail" (Module 3) ว่าทำไม Test ไม่ต้องแก้เลยตอนแยก God Class

## 4.2 SonarQube — Hands-on (25 นาที)

1. **SonarQube คืออะไร (2 นาที)** — Static analysis = วิเคราะห์ source โดยไม่รันโปรแกรม; ESLint/`tsc`/`flutter analyze` อยู่ใน editor แล้ว ส่วน SonarQube เป็น Server ตรวจคุณภาพ Code (Community Build ใช้ฟรี) รวม Issue + coverage + duplication + เกรด A–E + history
2. **ทุกคนลองทำในเครื่องตัวเอง (13 นาที)** — ทำตาม [Case 2](2_case_sonarqube_read_issues.md) ข้อ 1–4 ผู้สอนทำไปพร้อมกันบนจอ: เปิด SonarQube → Token → `test:cov` + `lint:report` → Scan ที่ Root · เจอ `must define ... sonar.projectKey` = รันผิดโฟลเดอร์
3. **อ่าน Report (7 นาที)** — project `request-management-system`: Summary → Overall Code ไล่ทีละช่อง (ตาราง "ผลที่ควรเห็น" ใน Case 2: Security A, Reliability 2 issues → C, Maintainability A, Coverage 27.9%, Duplications 0.0%) → เกรด Security / Reliability ดูจาก Issue ที่ร้ายแรงที่สุด ไม่ใช่จำนวน → Issues → เปิด `S8786` ใน `apps/web/src/features/auth/validation.ts` → แท็บ *Why is this an issue?*
4. **Triage (3 นาที)** — issue เดียวกันใน `apps/web/src/lib/backend.ts` (regex กับค่า `API_URL` จาก env) เสี่ยงเท่ากันไหม? → `EMAIL_PATTERN` รับ Input ผู้ใช้ → แก้ · `backendUrl()` ใช้ค่าที่ทีมคุม → Accept พร้อมเหตุผลได้ · **สาธิตเร็ว ๆ:** แก้ `EMAIL_PATTERN` → Scan ซ้ำ → Issue หาย (`backendUrl()` ไม่ต้องแก้ — วิธีแก้อยู่ใน Case 2)
   - ห้ามสอน: branch / MR analysis, MR decoration, Dart — Community Build ไม่รองรับ (Verified); การต่อกับ GitLab CI อยู่ใน Module 7

## 4.3 Code Review Checklist (5 นาที)

เดิน [code-review-checklist.md](code-review-checklist.md) เร็ว ๆ เน้นหมวด 0 (อ่าน requirement + ตรวจ checkbox), 6 Performance, 7 Security — ใช้ Checklist เดียวกันทั้งทีม เลือกเฉพาะหมวดที่ MR แตะ

### ถ้า SonarQube มีปัญหา

- เครื่องผู้เรียน RAM ไม่พอ / Docker ไม่ขึ้น → ดูของผู้สอนบนจอ หรือจับคู่กับเพื่อน
- SonarQube ล่ม → เปิดผลที่ผู้สอน Scan ไว้ล่วงหน้า หรือใช้ภาพ Summary บนสไลด์

### ปิดหลังจบ

```bash
docker stop rms-sonarqube     # เปิดใหม่: docker start rms-sonarqube
docker rm -f rms-sonarqube    # ลบทิ้ง (ข้อมูลหาย ถ้าไม่ได้ใส่ Volume)
```

## Known Issues / Prerequisites สำหรับวันสอน

- SonarQube Community Build ใช้ **embedded H2** (มีแถบเตือนสีเหลืองบนทุกหน้า) — พอสำหรับอบรม แต่ upgrade version ไม่ได้; ถ้าต้องการเก็บข้อมูลยาว ใช้ PostgreSQL ตามเอกสาร SonarQube
- Elasticsearch ใน SonarQube ไม่ยอมเริ่มถ้า disk ว่าง < 10% ของ disk ทั้งหมด — ทางแก้ชั่วคราวสำหรับเครื่องอบรม: `-e SONAR_SEARCH_JAVAADDITIONALOPTS="-Dcluster.routing.allocation.disk.threshold_enabled=false"` (ไม่ใช้กับ production)
- Linux: `vm.max_map_count` ต้อง ≥ 262144
- Screenshot ในเอกสารสอนมาจาก SonarQube Community Build **26.11** — version อื่นหน้าตาอาจต่าง (ชื่อ Profile, MQR mode, "Security Hotspots — Deprecated")
