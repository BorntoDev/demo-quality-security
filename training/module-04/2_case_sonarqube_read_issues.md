# Case 2 — SonarQube: run an analysis, read an issue, see a new issue fail the gate (4.2 SonarQube)

**ทดสอบ / ทำอะไร:** วิเคราะห์ `examples/` ด้วย SonarQube อ่าน Measures (Cognitive Complexity) แล้วเพิ่มโค้ดที่ผิด Rule หนึ่งบรรทัด → เห็น **Issue ใหม่** และ Quality Gate **Failed** บน New Code → คืนค่า → **Passed** · ทดลองเปลี่ยน Quality Profile แล้วเห็นว่า Issue ขึ้นกับ "ชุด Rule" ไม่ใช่แค่โค้ด

**ไฟล์:**
- `training/module-04/examples/src/01-review-sla/after.ts` — comment `👉 ลองทำ (Case 2)` อยู่เหนือ `export const REVIEW_SLA_HOURS = 48;`
- `sonar-project.properties` (root) — config ของทั้ง RMS (ใช้ใน Case 4)

## เตรียม SonarQube (ครั้งเดียว — ผู้สอนเปิดเครื่องเดียวให้ทั้งห้องได้)

| | ค่าที่ตรวจแล้ว |
|---|---|
| Server | **SonarQube Community Build 26.11.0.134175** — `sonarqube:26.11.0.134175-community` (embedded H2: ใช้อบรมเท่านั้น) |
| Scanner | `sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0` (SonarScanner CLI 8.5.0.16571) |
| Default | Quality Profile TS/JS **Sonar way core** · Quality Gate **Sonar way** |

```bash
docker run -d --name rms-sonarqube -p 9000:9000 \
  -v rms-sonarqube-data:/opt/sonarqube/data -v rms-sonarqube-extensions:/opt/sonarqube/extensions \
  sonarqube:26.11.0.134175-community
# รอ http://localhost:9000/api/system/status → "UP" แล้ว login admin/admin (ระบบบังคับเปลี่ยนรหัส)
# My Account → Security → Generate Token แล้ว:
export SONAR_TOKEN=<token ของคุณ>                       # ห้าม commit token
export SONAR_HOST_URL=http://localhost:9000 SCANNER_NETWORK="--network host"           # Linux
# export SONAR_HOST_URL=http://host.docker.internal:9000 SCANNER_NETWORK=""          # macOS / Windows (ยังไม่ได้ทดสอบ)
```

ใช้ RAM ~2 GB · Linux ต้อง `sudo sysctl -w vm.max_map_count=262144` · Community Build **ไม่รองรับ** Dart/Flutter (ใช้ `flutter analyze`), Branch และ Merge Request analysis (scanner หยุดด้วย *"Developer Edition or above is required"*) — การต่อ GitLab CI อยู่ใน Module 7

**รัน (ใน `training/module-04/examples`):**
```bash
npm install && npm run test:cov       # coverage/lcov.info จาก test จริง
docker run --rm $SCANNER_NETWORK -v "$PWD:$PWD" -w "$PWD" -e SONAR_HOST_URL -e SONAR_TOKEN \
  sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0 \
  -Dsonar.projectKey=rms-m04-<ชื่อ>-examples -Dsonar.sources=src -Dsonar.tests=src \
  -Dsonar.test.inclusions='src/**/*.test.ts' -Dsonar.exclusions='src/**/*.test.ts' \
  -Dsonar.javascript.lcov.reportPaths=coverage/lcov.info
```

ต้อง Mount ด้วย **path เดิม** (`-v "$PWD:$PWD" -w "$PWD"`) — ถ้าใช้ `/usr/src` scan ยังผ่าน แต่ Issue จาก ESLint (ไฟล์ `reports/eslint.json` ที่เก็บ absolute path) จะหายทั้งหมด

## ลองทำ

1. รัน Scan ครั้งแรก → http://localhost:9000 → project ของคุณ: **0 issues** (Profile *Sonar way core*)
2. **Measures → Complexity → Cognitive Complexity**: `01-review-sla/before.ts` = **32**, `after.ts` = **4** (Cyclomatic กลับเพิ่ม 13 → 17 เพราะมีฟังก์ชันมากขึ้น — Cognitive วัดความอ่านยาก, Cyclomatic วัดจำนวนเส้นทาง)
3. ใน `after.ts` ตรง `👉 ลองทำ (Case 2)` เปลี่ยนเป็น `export const REVIEW_SLA_HOURS = parseInt('48');` → `npm run test:cov` → ยัง **Pass** `Tests  40 passed (40)`
4. Scan อีกครั้ง → Issue ใหม่ 1 รายการ และ Quality Gate **Failed**:
   ```text
   typescript:S7773  src/01-review-sla/after.ts:10  Prefer `Number.parseInt` over `parseInt`.
   Impact: Reliability / Medium, Maintainability / Low
   Quality Gate: Failed — new_violations = 1 (บรรทัดที่แก้แต่ยังไม่ commit นับเป็น New Code)
   ```
   เปิด Issue แล้วอ่านทีละส่วน: Rule key → Impact → Effort → แท็บ *Why is this an issue?* / *How can I fix it?*
5. คืนค่าเป็น `= 48;` → `npm run test:cov` → Scan → **0 open issues**, Quality Gate **Passed** (SonarQube ปิด Issue ให้เอง)
6. (ทำเพิ่ม) Project Settings → Quality Profiles → TypeScript = **Sonar way extended** → Scan ซ้ำ → **6 issues** (`S3776` Cognitive Complexity 32 ใน `before.ts` + `S7781` × 5 ใน `02-csv-export/before.ts`) ทั้งที่โค้ดเหมือนเดิม

## ผลที่ควรเห็น

| | Quality Profile | Quality Gate |
|---|---|---|
| คืออะไร | ชุด Rule ที่ใช้ตรวจ (แยกตามภาษา) | เงื่อนไขผ่าน / ไม่ผ่านของทั้ง Project |
| ผลลัพธ์ | Issues | Passed / Failed |
| Built-in (26.11, TS) | **Sonar way core** (default, 199 rules), extended (252), comprehensive (440), Sonar agentic AI (376) | **Sonar way**: New Code มี 0 issues, Hotspots reviewed, Coverage ≥ 80%, Duplications ≤ 3% |
| ในเคสนี้ | core 0 → extended 6 issues (ข้อ 6) | 1 new issue → Failed (ข้อ 4) |

อ่านหน้า Summary: Quality Gate → Security / Reliability / Maintainability (Issue + Rating A–E) → Coverage (Line + Condition, นำเข้าจาก lcov — SonarQube ไม่รัน Test เอง) → Duplications · สถานะ Issue: **Open** → แก้แล้วปิดเอง, **Accepted** (ยอมรับความเสี่ยง ต้องเขียนเหตุผล), **False positive** · Triage ต้องดูบริบท: RMS `main` มี `S8786` (Regex backtracking) 2 จุด — `EMAIL_PATTERN` รับ Input ผู้ใช้ (ควรแก้) ส่วน `backendUrl()` ใช้ `API_URL` ที่ทีมคุม (อาจ Accept)

## เฉลย / คืนค่า

- ข้อ 4: แก้ด้วย `Number.parseInt('48', 10)` หรือดีที่สุดคือคืนค่าคงที่ `48` เหมือนเดิม
- คืนค่า: `git checkout -- training/module-04/examples/src/01-review-sla/after.ts` · Profile กลับเป็น *Sonar way core* · ลบ project ทดลองที่ Administration → Projects

> Verified ในการเตรียมงาน (cloud sandbox, SonarQube Community Build 26.11): ข้อ 1–5 ตามผลที่แสดง (project `rms-m04-case2`), ข้อ 6 กับ project `rms-m04-examples`
