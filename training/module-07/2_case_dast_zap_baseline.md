# Case 2 — DAST ด้วย OWASP ZAP Baseline: Policy ตัดสินว่า Fail หรือไม่

**ทดสอบ / ทำอะไร** — สแกน RMS Web ที่ **กำลังรันอยู่** ด้วย ZAP Baseline (Spider + Passive Rules ไม่ส่ง Payload โจมตี)
แล้วดูว่า Policy (`FAIL` / `WARN` / `IGNORE`) ทำให้ Scan ผ่านหรือไม่ผ่าน — ใช้กับ **Local Training Stack ของตัวเองเท่านั้น**

**ไฟล์**

- `training/module-07/security/zap/baseline-rules.tsv` — Policy ของ RMS (มีคอมเมนต์ `CASE 2` / `👉 ลองทำ (Case 2)` เหนือ Rule 10038)
- `apps/web/next.config.ts` — Security Headers ของ Web (ยังไม่มี Content-Security-Policy)

**รัน** — เริ่มระบบตาม README หลักก่อน (`docker compose up -d --build` + seed) แล้ว:

```bash
training/module-07/scripts/run-dast.sh                              # http://localhost:3000
training/module-07/scripts/run-dast.sh http://localhost:4000/api/docs   # API (Swagger UI)
```

Script ปฏิเสธ Target ที่ไม่ใช่ `localhost` / `127.0.0.1` / `host.docker.internal` (exit 2) · บน Docker Desktop (macOS / Windows)
จะเปลี่ยน `localhost` เป็น `host.docker.internal` ให้เอง · Report: `training/module-07/security-reports/local/zap-baseline.html`

## ลองทำ

1. รัน `run-dast.sh` → **Pass** (exit 0) แต่มีคำเตือน:

   ```text
   WARN-NEW: Content Security Policy (CSP) Header Not Set [10038] x 4
   FAIL-NEW: 0  FAIL-INPROG: 0  WARN-NEW: 3  WARN-INPROG: 0  INFO: 0  IGNORE: 2  PASS: 57
   ```

2. เปิด `zap-baseline.html` — อ่าน Alert: **CSP Header Not Set** (Medium) และ **Sensitive Information in URL** (Informational:
   Spider ส่งฟอร์ม Login เป็น `GET /login?email=…&password=…` เพราะ `<form>` ใน `login-form.tsx` ไม่มี `method="post"`)
3. ทีมตัดสินใจว่า "ไม่มี CSP ต้องไม่ผ่าน": ใน `baseline-rules.tsv` เปลี่ยน `10038	WARN` เป็น `10038	FAIL` (คั่นด้วย Tab)
4. รันใหม่ → **Fail** (exit 1): `FAIL-NEW: Content Security Policy (CSP) Header Not Set [10038] x 4` และ `FAIL-NEW: 1`
5. คืนค่า Policy เป็น `WARN` → รันใหม่ → **Pass** (exit 0)
6. (ลองต่อ) สแกน API: `run-dast.sh http://localhost:4000/api/docs` — สแกนแยกนี้พบ CSP Directive ของ Swagger UI (Rule 10055) ซึ่ง Policy ตั้งเป็น WARN

## ผลที่ควรเห็น

| ขั้น | ผล (รันจริงใน Cloud Sandbox 2026-12-03, ZAP 2.17.1, ~1 นาทีต่อรอบ) |
|---|---|
| 1 / 5 | 0 FAIL, 3 WARN (10038, 10024, 10019), 2 IGNORE, exit 0 |
| 4 | 1 FAIL (10038), 2 WARN, exit 1 |
| 6 | (สแกน API แบบไม่ใช้ Policy ที่เก็บไว้ใน `security-reports/dast/zap-api.html`) 10055 CSP (Medium), 10096 Timestamp Disclosure (Low, False Positive) — การรันผ่าน `run-dast.sh` กับ API ยังไม่ได้ทดลอง |

## เฉลย / คืนค่า

- คืนค่า: `git checkout -- training/module-07/security/zap/baseline-rules.tsv`
- แก้ที่ต้นเหตุ (**ยังไม่ได้ทดลอง — Proposed**): เพิ่ม CSP ใน `apps/web/next.config.ts` (Next.js แนะนำแบบ nonce ผ่าน Middleware) และ
  `method="post"` ให้ฟอร์ม Login จากนั้น Rebuild Web แล้วสแกนซ้ำ
- ใน Pipeline (Case 5) Job `dast:zap-baseline` เป็น `allow_failure: true`: Rule ที่ FAIL ทำให้ Job เป็น Warning แต่ไม่ Block Merge
- Active Scan (`zap-full-scan.py`, `zap-api-scan.py`) ส่ง Payload จริงและสร้างข้อมูลในระบบ — ใช้กับ Stack ของตัวเองที่ Reset ได้เท่านั้น
- ผลสแกนเต็มที่เก็บไว้: `training/module-07/security-reports/dast/`
