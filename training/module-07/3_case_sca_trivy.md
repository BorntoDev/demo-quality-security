# Case 3 — SCA ด้วย Trivy: CVE ใน Dependency → Override → ผ่าน

**ทดสอบ / ทำอะไร** — สแกน Lockfile ของทุก App (`package-lock.json`, `pubspec.lock`) หา Dependency ที่มี CVE แล้วแก้แบบไม่ทำให้
Prisma พัง — Job `sca:trivy` ใน Pipeline (Case 5) ใช้คำสั่งเดียวกัน และ Fail เมื่อพบ HIGH / CRITICAL

**ไฟล์**

- `apps/api/package.json`, `apps/api/package-lock.json` — ที่แก้ (JSON ใส่คอมเมนต์ไม่ได้ จึงไม่มีคอมเมนต์ `ลองทำ` ในไฟล์นี้)
- `training/module-07/security/trivy/trivyignore.example.yaml` — ตัวอย่าง Risk Acceptance ที่มีวันหมดอายุ (มีคอมเมนต์ `CASE 3`)

**รัน**

```bash
training/module-07/scripts/run-sca.sh          # trivy fs → trivy-sca.json แล้ว Gate: HIGH,CRITICAL → exit 1
(cd apps/api && npm ls effect)                 # Dependency นี้มาจากไหน
```

ครั้งแรก Trivy ดาวน์โหลดฐานข้อมูลช่องโหว่ (~140 MB, เก็บใน `~/.cache/trivy`) · Report: `training/module-07/security-reports/local/trivy-sca.json`

## ลองทำ

1. รัน `run-sca.sh` → **Fail** (exit 1):

   ```text
   Total: 1 (HIGH: 1, CRITICAL: 0)
   │ effect  │ CVE-2026-121707 │ HIGH │ fixed │ 3.20.0 │ 3.22.1 │ Effect: ReDoS in Schema.TemplateLiteral compiled regex │
   ```

2. หาที่มา: `npm ls effect` → `prisma@7.10.1` → `@prisma/config@7.10.1` → `effect@3.20.0` (**Transitive Dependency** ที่ Prisma Pin ไว้)
3. อ่าน CVE: CVSS v4.0 **8.7** (`AV:N/AC:L/PR:N/UI:N/VA:H` — โจมตีผ่าน Network ได้ ไม่ต้อง Login กระทบ Availability) แต่ใน RMS
   `effect` ใช้แค่ตอนรัน Prisma CLI ไม่ได้รับ Input จากผู้ใช้ → Risk จริงต่ำกว่า CVSS แต่แก้ง่าย จึงควรแก้
4. **ทางเลือก A — แก้:** เพิ่มใน `apps/api/package.json` แล้ว `npm install` ใน `apps/api` (Lockfile เปลี่ยนเฉพาะ `node_modules/effect`)

   ```json
   "overrides": { "effect": "3.22.1" }
   ```

   รัน `run-sca.sh` ใหม่ → **Pass** (exit 0, ไม่มีตาราง HIGH)
5. **ทางเลือก B — ยอมรับความเสี่ยงชั่วคราว:** `IGNOREFILE=training/module-07/security/trivy/trivyignore.example.yaml training/module-07/scripts/run-sca.sh`
   → exit 0 จนถึง `expired_at: 2027-01-31` หลังจากนั้น Gate จะ Fail อีกครั้ง
6. อย่าใช้ `npm audit fix --force`: `npm audit` เห็น Advisory เดียวกัน (3 high) แต่จะ **Downgrade** เป็น `prisma@6.12.0` (Breaking Change)
   — ผลจริง: `training/module-07/security-reports/sca/npm-audit-api.txt`

## ผลที่ควรเห็น

| ขั้น | ผล (รันจริงใน Cloud Sandbox 2026-12-03, Trivy 0.77.0) |
|---|---|
| 1 | API: HIGH 1 · Web, Mobile (`pubspec.lock`): 0 · exit 1 |
| 4 | exit 0 · `npm audit` 0 vulnerabilities · API typecheck, Unit 7 และ E2E ผ่าน, `prisma migrate status` ใช้ได้ |
| 5 | exit 0 |

## เฉลย / คืนค่า

- เฉลยทางเลือก A (package.json + lockfile): `git apply training/module-07/workshop/patches/fix-sca-effect-override.patch` แล้วรัน `npm install` ใน `apps/api`
- คืนค่า: `git apply -R training/module-07/workshop/patches/fix-sca-effect-override.patch` แล้ว `npm install` ใน `apps/api` อีกครั้ง
- Risk Acceptance ต้องมีเจ้าของ เหตุผลเฉพาะของ RMS และวันหมดอายุ — ไม่ใช่การปิด Scanner
- (อ่านเพิ่มเติม) Container Image ของ RMS มี HIGH เพิ่มจาก Base Image `node:24-alpine`: `training/module-07/security-reports/container/`
