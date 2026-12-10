# Case 1 — SAST: สแกนโค้ดด้วย Semgrep

**Semgrep คืออะไร** — เครื่องมือที่อ่าน Source Code แล้วบอกว่าบรรทัดไหนเขียนแบบไม่ปลอดภัย ไม่ต้องเปิดระบบก่อนก็สแกนได้

## 1. ติดตั้ง (ทำครั้งเดียว)

| เครื่อง | คำสั่ง |
|---|---|
| macOS | `brew install semgrep` |
| Linux / Windows (ใช้ใน WSL) | `sudo apt install -y pipx` แล้ว `pipx install semgrep` |

ตรวจว่าติดตั้งแล้ว:

```bash
semgrep --version
```

- ถ้าขึ้น `semgrep: command not found` หลังใช้ pipx ให้รัน `pipx ensurepath` แล้วเปิด Terminal ใหม่
- ไม่อยากติดตั้ง แต่มี Docker → ดูหัวข้อ "ใช้ Docker แทน" ท้ายไฟล์

## 2. รัน

เปิด Terminal ที่โฟลเดอร์บนสุดของ Repository แล้วรัน:

```bash
semgrep scan --config p/default --config training/module-07/security/semgrep/rms-rules.yml apps
```

- `--config p/default` ใช้ชุดกฎมาตรฐานของ Semgrep (โหลดจาก Internet)
- `--config training/module-07/security/semgrep/rms-rules.yml` เพิ่มกฎของ RMS อีก 5 ข้อ
- `apps` สแกนโค้ดในโฟลเดอร์ `apps`

ไม่มี Internet ให้ลบ `--config p/default` ออก จะเหลือแค่กฎของ RMS

## 3. อ่านผล

```text
    apps/api/src/common/middleware/request-logger.middleware.ts
   ❯❯❱ javascript.express.security.audit.remote-property-injection.remote-property-injection
           28┆ request.headers[REQUEST_ID_HEADER] = requestId;

 • Findings: 1 (1 blocking)
```

- บรรทัดแรกบอกไฟล์ที่เจอ
- บรรทัด `❯❯❱` บอกชื่อกฎที่จับได้
- `28┆` บอกว่าเป็นบรรทัดที่ 28 ในไฟล์
- `Findings: 1` บอกว่าเจอทั้งหมด 1 จุด

## 4. ลองทำ: จุดนี้อันตรายจริงไหม

1. เปิด `apps/api/src/common/middleware/request-logger.middleware.ts` ที่บรรทัด 28
2. กฎนี้สงสัยว่าค่าใน `[ ]` มาจากผู้ใช้ แต่ `REQUEST_ID_HEADER` เป็นค่าคงที่ `'x-request-id'` ที่เขียนไว้ในโค้ด
   → ไม่อันตราย เป็นการแจ้งเตือนผิด (**False Positive**)
3. ลบบรรทัดที่ขึ้นต้นด้วย `// ลองทำ (Case 1)` แล้วใส่ 2 บรรทัดนี้แทน (บรรทัดแรกเขียนเหตุผล บรรทัดที่สองปิดเฉพาะกฎนี้):

   ```ts
   // Triaged false positive (Module 7): the key is the constant 'x-request-id', not user input.
   // nosemgrep: javascript.express.security.audit.remote-property-injection.remote-property-injection
   ```

   ต้องใส่ชื่อกฎทุกครั้ง ถ้าเขียน `// nosemgrep` เฉย ๆ จะปิดทุกกฎในบรรทัดนั้น

4. รันคำสั่งเดิมอีกครั้ง → `Findings: 0 (0 blocking)`

## 5. ลองต่อ: ดูว่ากฎของ RMS จับอะไรได้บ้าง

```bash
semgrep scan --config training/module-07/security/semgrep/rms-rules.yml training/module-07/security/semgrep/
```

เจอ 7 จุดในไฟล์ตัวอย่างที่ตั้งใจเขียนให้ไม่ปลอดภัย เช่น SQL ที่ต่อ String เอง (`$queryRawUnsafe`) และ JWT Secret ที่เขียนไว้ในโค้ด

## ใช้ใน Pipeline

เติม `--error` ท้ายคำสั่ง ถ้าเจอปัญหา คำสั่งจะจบด้วย exit code 1 ทำให้ Job ใน Pipeline ไม่ผ่าน (ดู Case 4)

```bash
semgrep scan --config p/default --config training/module-07/security/semgrep/rms-rules.yml --error apps
```

## ผลที่ควรเห็น (Semgrep 1.187.0)

| ขั้น | ผล |
|---|---|
| 2. รันครั้งแรก | ใช้ 296 กฎ, เจอ 1 จุด (ถ้าใส่ `--error` ได้ exit 1) |
| 4. หลังใส่ `nosemgrep` | เจอ 0 จุด, exit 0 |
| ไม่ใส่ `p/default` | ใช้ 5 กฎ, เจอ 0 จุด |
| 5. ไฟล์ตัวอย่าง | เจอ 7 จุด |

Semgrep สแกนเฉพาะไฟล์ที่อยู่ใน Git ไฟล์ใหม่ที่ยังไม่ได้ `git add` จะไม่ถูกสแกน

## เฉลย / คืนค่า

- เฉลยข้อ 3: `git apply training/module-07/workshop/patches/fix-sast-triage-false-positive.patch`
- คืนค่า: `git checkout -- apps/api/src/common/middleware/request-logger.middleware.ts`
- ไม่นับเป็นการแก้: ลบ Job, ใส่ `allow_failure: true` ให้ SAST หรือปิดกฎทั้งตัว
- ถ้าอันตรายจริง (**True Positive**) ให้แก้โค้ด เช่น ใช้ `$queryRaw` แบบ Template (`` $queryRaw`… ${value}` ``) แทน `$queryRawUnsafe`

## ใช้ Docker แทน (ไม่ต้องติดตั้ง Semgrep)

พิมพ์บรรทัดนี้ใน Terminal (ที่โฟลเดอร์บนสุดของ Repository) แล้วกด Enter

`run-sast.sh` เป็นไฟล์ Script ที่สั่ง Semgrep ใน Docker ให้สแกนแบบเดียวกับข้อ 2

```bash
training/module-07/scripts/run-sast.sh              # รันคำสั่งเดียวกันใน Docker (semgrep/semgrep:1.187.0) พร้อม --error
OFFLINE=1 training/module-07/scripts/run-sast.sh    # ไม่มี Internet: ใช้เฉพาะกฎของ RMS
```

ผลสแกนเก็บไว้ที่ `training/module-07/security-reports/local/` (Git ไม่เก็บโฟลเดอร์นี้)
