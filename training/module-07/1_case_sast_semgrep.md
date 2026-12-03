# Case 1 — SAST ด้วย Semgrep: Finding → Triage → แก้ → ผ่าน

**ทดสอบ / ทำอะไร** — สแกน Source Code ของ RMS ด้วย Semgrep CE (SAST) อ่าน Finding จริง แล้วตัดสินว่าเป็น True หรือ False Positive
ก่อนแก้ — Job `sast:semgrep` ใน Pipeline (Case 5) ใช้คำสั่งเดียวกัน

**ไฟล์**

- `apps/api/src/common/middleware/request-logger.middleware.ts` — บรรทัดที่ Semgrep แจ้ง (มีคอมเมนต์ `CASE 1` / `👉 ลองทำ (Case 1)`)
- `training/module-07/security/semgrep/rms-rules.yml` — 5 กฎของ RMS (+ ตัวอย่างโค้ดที่ไม่ปลอดภัย `rms-rules.ts`, `rms-rules.tsx` ใช้ทดสอบกฎเท่านั้น)

**รัน** (จาก Root ของ Repository, ต้องมี Docker)

```bash
training/module-07/scripts/run-sast.sh              # p/default (จาก semgrep.dev) + กฎของ RMS
OFFLINE=1 training/module-07/scripts/run-sast.sh    # ไม่มี Internet: ใช้เฉพาะกฎของ RMS
```

Report: `training/module-07/security-reports/local/semgrep.json`, `gl-sast-report.json` (git-ignored)

## ลองทำ

1. รัน `run-sast.sh` → **Fail** (exit 1):

   ```text
   ❯❯❱ javascript.express.security.audit.remote-property-injection.remote-property-injection
          28┆ request.headers[REQUEST_ID_HEADER] = requestId;
    • Findings: 1 (1 blocking)
   ```

2. เปิดไฟล์ middleware ที่บรรทัด 28 — Rule สงสัยว่า Key ใน `[...]` มาจากผู้ใช้ แต่ `REQUEST_ID_HEADER` คือค่าคงที่ `'x-request-id'`
   → **False Positive** (Semgrep ให้ Confidence LOW เองด้วย)
3. แทนบรรทัด `👉 ลองทำ (Case 1)` ด้วยเหตุผล + `// nosemgrep: <rule-id>` (ระบุ Rule ID เสมอ — `nosemgrep` เปล่า ๆ จะปิดทุก Rule ในบรรทัดนั้น)
4. รันใหม่ → **Pass** (exit 0): ` • Findings: 0 (0 blocking)`
5. (ลองต่อ) ดูว่ากฎของ RMS จับโค้ดที่ไม่ปลอดภัยได้: สแกนไฟล์ตัวอย่างของกฎ → `Findings: 7 (7 blocking)` เช่น
   `rms-prisma-raw-query-with-interpolation` ที่ `$queryRawUnsafe(\`… ${search} …\`)` และ `rms-jwt-secret-hardcoded`

   ```bash
   docker run --rm -v "$PWD":/src -w /src semgrep/semgrep:1.187.0 semgrep scan --metrics=off \
     --config training/module-07/security/semgrep/rms-rules.yml training/module-07/security/semgrep/
   ```

## ผลที่ควรเห็น

| ขั้น | ผล (รันจริงใน Cloud Sandbox 2026-12-03, Semgrep 1.187.0) |
|---|---|
| 1 | 296 Rules, 229 ไฟล์ (เฉพาะไฟล์ที่ Track ใน Git), 1 Finding, exit 1 |
| 4 | 0 Findings, exit 0 |
| `OFFLINE=1` | 5 Rules, 0 Findings, exit 0 |
| 5 | 7 Findings ในไฟล์ตัวอย่าง (`semgrep --test` ของกฎทั้ง 5: `5/5: ✓ All tests passed`) |

## เฉลย / คืนค่า

- เฉลยขั้นที่ 3: `git apply training/module-07/workshop/patches/fix-sast-triage-false-positive.patch` —
  เพิ่ม `// Triaged false positive …` และ `// nosemgrep: javascript.express.security.audit.remote-property-injection.remote-property-injection`
- คืนค่า: `git apply -R training/module-07/workshop/patches/fix-sast-triage-false-positive.patch` (หรือ `git checkout -- <file>`)
- ไม่ยอมรับเป็นการแก้: ลบ Job, ใส่ `allow_failure: true` ให้ SAST หรือปิด Rule ทั้งตัวใน Config
- ถ้าเป็น True Positive (เช่น `$queryRawUnsafe` กับค่าจากผู้ใช้) ให้แก้โค้ด: ใช้ Query Builder หรือ `$queryRaw\`… ${value}\`` (Bind Parameter)
