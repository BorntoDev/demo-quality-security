# Case 2 — DAST: สแกนเว็บที่กำลังรันด้วย ZAP

**ZAP คืออะไร** — เครื่องมือฟรีที่เปิดเว็บของเราแบบเดียวกับผู้ใช้ เดินตามลิงก์ไปทุกหน้า แล้วบอกว่าหน้าไหนตั้งค่าไม่ปลอดภัย
เช่น ไม่มี Security Header ต้องเปิดระบบให้ทำงานก่อนจึงจะสแกนได้

**ข้อควรระวัง** — สแกนได้เฉพาะ RMS ที่รันบนเครื่องตัวเองเท่านั้น ห้ามสแกนระบบจริง (Production) หรือเว็บของคนอื่น

## 1. เปิด RMS ก่อน

เปิด Docker Desktop ไว้ก่อน แล้วรัน:

```bash
docker compose up -d --build
docker compose run --rm api-tools npm run db:seed
```

เปิด <http://localhost:3000> ใน Browser ให้เห็นหน้า Login ก่อน แล้วค่อยสแกน

## 2. รัน

เปิด Terminal ที่โฟลเดอร์บนสุดของ Repository แล้วรัน:

```bash
docker run --rm -v "$PWD/training/module-07/security/zap:/zap/wrk" zaproxy/zap-stable:2.17.1 \
  zap-baseline.py -t http://host.docker.internal:3000 -c baseline-rules.tsv -I -r zap-report.html
```

- `docker run --rm zaproxy/zap-stable:2.17.1` เปิด ZAP ใน Docker แล้วลบทิ้งเมื่อรันเสร็จ
- `-v "$PWD/training/module-07/security/zap:/zap/wrk"` ให้ ZAP เห็นโฟลเดอร์ที่มีไฟล์กฎ และเขียน Report ลงโฟลเดอร์นี้
- `zap-baseline.py` สแกนแบบ Baseline คือดูหน้าเว็บอย่างเดียว ไม่ส่งข้อมูลโจมตีเข้าไป
- `-t http://host.docker.internal:3000` เว็บที่จะสแกน (ZAP อยู่ใน Docker จึงเรียกเครื่องเราว่า `host.docker.internal` แทน `localhost`)
- `-c baseline-rules.tsv` ใช้กฎของ RMS (ดูข้อ 3)
- `-I` ให้ WARN เป็นแค่คำเตือน ไม่ทำให้ไม่ผ่าน
- `-r zap-report.html` ชื่อไฟล์ Report

## 3. ระดับความร้ายแรง กับ กฎของ RMS

มี 2 เรื่องที่แยกกัน:

- **ระดับความร้ายแรง** (High / Medium / Low / Informational) — ZAP กำหนดมาให้ในแต่ละกฎ แสดงอยู่ใน Report
- **กฎของ RMS** (`baseline-rules.tsv`) — ทีมตัดสินใจเองว่าแต่ละกฎให้ทำอะไร: `FAIL` ไม่ผ่าน, `WARN` เตือนแต่ยังผ่าน, `IGNORE` ไม่นับ

ตัวอย่างในไฟล์ `training/module-07/security/zap/baseline-rules.tsv`:

```text
10024	FAIL	(Information Disclosure - Sensitive Information in URL - RMS: High, ...)
10038	WARN	(Content Security Policy (CSP) Header Not Set - known issue, ...)
10096	IGNORE	(Timestamp Disclosure - Unix - false positive: ...)
```

- ช่องแรก: เลขกฎของ ZAP
- ช่องสอง: ทีมให้ทำอะไรกับกฎนี้
- ช่องสาม: ชื่อกฎและเหตุผล
- กฎที่ไม่ได้เขียนไว้ในไฟล์จะนับเป็น `WARN`

## 4. อ่านผล

ใน Terminal แต่ละบรรทัดบอกว่าเจอกฎไหน กี่หน้า และนับเป็นอะไรตามไฟล์กฎ เช่น:

```text
FAIL-NEW: Information Disclosure - Sensitive Information in URL [10024] x 2
WARN-NEW: Content Security Policy (CSP) Header Not Set [10038] x 4
```

- `[10024]` เลขกฎของ ZAP
- `x 2` เจอ 2 ที่
- บรรทัดสรุปท้ายสุดขึ้นต้นด้วย `FAIL-NEW:` ถ้าตัวเลขหลัง `FAIL-NEW:` มากกว่า 0 แปลว่าไม่ผ่าน

ดูรายละเอียดใน Browser: เปิดไฟล์ `training/module-07/security/zap/zap-report.html`

## 5. ลองทำ: แก้ฟอร์ม Login

1. เปิด `apps/web/src/features/auth/components/login-form.tsx`
2. เพิ่ม `method="post"` ที่บรรทัด `<form`

   ```tsx
   <form method="post" noValidate onSubmit={handleSubmit} aria-label="Login" className="space-y-5">
   ```

3. Build Web ใหม่: `docker compose up -d --build web`
4. รันคำสั่งสแกนเดิม → ผ่าน

## ใช้ใน Pipeline

ZAP จบด้วย exit code 1 เมื่อมีกฎที่ตั้งเป็น `FAIL` ส่วน `WARN` ไม่ทำให้ไม่ผ่าน (เพราะใส่ `-I`)
ใน Pipeline (Case 5) Job `dast:zap-baseline` ตั้ง `allow_failure: true` ไว้ จึงขึ้นเป็นคำเตือน แต่ไม่ Block Merge

## เฉลย / คืนค่า

- เฉลย: `git apply training/module-07/workshop/patches/fix-dast-login-form-post.patch` แล้ว `docker compose up -d --build web`
- คืนค่า: `git apply -R training/module-07/workshop/patches/fix-dast-login-form-post.patch` แล้ว `docker compose up -d --build web`
- แก้เรื่อง CSP (**ยังไม่ได้ทดลอง**): เพิ่ม CSP ใน `apps/web/next.config.ts` (Next.js แนะนำแบบ nonce ผ่าน Middleware) ต้องกำหนดทุกแหล่งที่หน้าเว็บโหลด
  Script, CSS และ Font ตั้งผิดแล้วหน้าเว็บอาจพัง
- Active Scan (`zap-full-scan.py`, `zap-api-scan.py`) ส่งข้อมูลโจมตีจริงและสร้างข้อมูลในระบบ ใช้ได้เฉพาะ Stack ของตัวเองที่ล้างข้อมูลได้
- ผลสแกนเต็มที่เก็บไว้: `training/module-07/security-reports/dast/`

## ทางลัด: ใช้ Script (ใช้บน Linux ได้ด้วย)

พิมพ์บรรทัดนี้ใน Terminal (ที่โฟลเดอร์บนสุดของ Repository) แล้วกด Enter

```bash
training/module-07/scripts/run-dast.sh
```

Script นี้รันคำสั่ง ZAP แบบเดียวกับข้อ 2 ให้ ปรับที่อยู่เว็บให้ตรงกับเครื่อง (macOS / Windows / Linux) และไม่ยอมสแกนเว็บที่ไม่ใช่
`localhost` Report อยู่ที่ `training/module-07/security-reports/local/zap-baseline.html`
