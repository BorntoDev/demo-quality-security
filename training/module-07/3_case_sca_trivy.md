# Case 3 — SCA: หา Library ที่มีช่องโหว่ด้วย Trivy

**Trivy คืออะไร** — เครื่องมือที่อ่านไฟล์ Lockfile (`package-lock.json`, `pubspec.lock`) เพื่อดูว่าโปรเจกต์ใช้ Library ตัวไหน
เวอร์ชันอะไร แล้วเทียบกับฐานข้อมูลช่องโหว่ (CVE) ว่าตัวไหนมีช่องโหว่ที่รู้กันแล้ว

## 1. ติดตั้ง (ทำครั้งเดียว)

| เครื่อง | คำสั่ง |
|---|---|
| macOS | `brew install trivy` |
| Linux / Windows (ใช้ใน WSL) | ดาวน์โหลดไฟล์ `.deb` แล้วติดตั้ง (คำสั่งด้านล่าง) |

```bash
wget https://github.com/aquasecurity/trivy/releases/download/v0.77.0/trivy_0.77.0_Linux-64bit.deb
sudo dpkg -i trivy_0.77.0_Linux-64bit.deb
```

ตรวจว่าติดตั้งแล้ว:

```bash
trivy --version
```

ไม่อยากติดตั้ง แต่มี Docker → ดูหัวข้อ "ใช้ Docker แทน" ท้ายไฟล์

## 2. รัน

เปิด Terminal ที่โฟลเดอร์บนสุดของ Repository แล้วรัน:

```bash
trivy fs --scanners vuln --severity HIGH,CRITICAL .
```

- `fs` สแกนไฟล์ในเครื่อง
- `--scanners vuln` หาเฉพาะช่องโหว่ของ Library
- `--severity HIGH,CRITICAL` แสดงเฉพาะระดับสูงและวิกฤต
- `.` สแกนทั้ง Repository

ครั้งแรก Trivy จะดาวน์โหลดฐานข้อมูลช่องโหว่ก่อน ต้องต่อ Internet และรอสักครู่

## 3. อ่านผล

ส่วนแรกบอกว่าสแกนไฟล์ไหนบ้าง และเจอกี่ตัว:

```text
│ apps/api/package-lock.json   │ npm  │        1        │
│ apps/mobile/pubspec.lock     │ pub  │        0        │
│ apps/web/package-lock.json   │ npm  │        0        │
```

ส่วนที่สองบอกรายละเอียด:

```text
apps/api/package-lock.json (npm)
Total: 1 (HIGH: 1, CRITICAL: 0)

│ Library │  Vulnerability  │ Severity │ Status │ Installed Version │ Fixed Version │
│ effect  │ CVE-2026-121707 │ HIGH     │ fixed  │ 3.20.0            │ 3.22.1        │
```

- `Library` ชื่อ Library ที่มีช่องโหว่
- `Vulnerability` เลข CVE ของช่องโหว่
- `Severity` ระดับความร้ายแรง
- `Installed Version` เวอร์ชันที่ใช้อยู่
- `Fixed Version` เวอร์ชันที่แก้แล้ว ให้อัปเกรดเป็นเวอร์ชันนี้หรือใหม่กว่า

## 4. ลองทำ: แก้ช่องโหว่ใน `effect`

1. ดูว่า `effect` มาจากไหน (ต้อง `npm install` ใน `apps/api` ก่อน):

   ```bash
   cd apps/api && npm ls effect
   ```

   ได้ `prisma@7.10.1` → `@prisma/config@7.10.1` → `effect@3.20.0` แปลว่าเราไม่ได้ติดตั้ง `effect` เอง
   Prisma เป็นคนดึงมา (**Transitive Dependency**)

2. ประเมินความเสี่ยง: CVSS 8.7 (HIGH) แต่ใน RMS `effect` ถูกใช้แค่ตอนรันคำสั่งของ Prisma ไม่ได้รับข้อมูลจากผู้ใช้
   ความเสี่ยงจริงจึงต่ำกว่าคะแนน แต่แก้ง่าย จึงควรแก้

3. **แก้:** สั่งให้ npm ใช้ `effect` 3.22.1 แทนเวอร์ชันที่ Prisma ขอ (`overrides`)

   ```bash
   cd apps/api
   npm pkg set overrides.effect=3.22.1
   npm install
   cd ../..
   ```

   รัน Trivy ใหม่ → `apps/api/package-lock.json` เหลือ 0

## ใช้ใน Pipeline

เติม `--exit-code 1` ถ้าเจอ HIGH หรือ CRITICAL คำสั่งจะจบด้วย exit code 1 ทำให้ Job ใน Pipeline ไม่ผ่าน (ดู Case 4)

```bash
trivy fs --scanners vuln --severity HIGH,CRITICAL --exit-code 1 .
```

## เฉลย / คืนค่า

- เฉลย: `git apply training/module-07/workshop/patches/fix-sca-effect-override.patch` แล้ว `npm install` ใน `apps/api`
- คืนค่า: `git apply -R training/module-07/workshop/patches/fix-sca-effect-override.patch` แล้ว `npm install` ใน `apps/api` อีกครั้ง

## ใช้ Docker แทน (ไม่ต้องติดตั้ง Trivy)

พิมพ์บรรทัดนี้ใน Terminal (ที่โฟลเดอร์บนสุดของ Repository) แล้วกด Enter

`run-sca.sh` เป็นไฟล์ Script ที่สั่ง Trivy ใน Docker ให้สแกนแบบเดียวกับข้อ 2

```bash
training/module-07/scripts/run-sca.sh     # รันคำสั่งเดียวกันใน Docker (aquasec/trivy:0.77.0) พร้อม --exit-code 1
```

ผลสแกนเก็บไว้ที่ `training/module-07/security-reports/local/` (Git ไม่เก็บโฟลเดอร์นี้)

(อ่านเพิ่ม) Container Image ของ RMS มีช่องโหว่ HIGH เพิ่มจาก Base Image `node:24-alpine`: `training/module-07/security-reports/container/`
