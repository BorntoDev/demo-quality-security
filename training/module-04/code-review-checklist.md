# Code Review Checklist — RMS

ใช้ระหว่าง Review Merge Request — ไม่จำเป็นต้องครบทุกข้อในทุก MR ให้เลือกหมวดที่ MR นั้นแตะ
ข้อที่มีป้าย `[Auto]` ส่วนใหญ่ถูกตรวจด้วยเครื่องมืออยู่แล้ว (ESLint / `tsc` / `flutter analyze` / Test / SonarQube) — **ดูผลของเครื่องมือก่อน** แล้วใช้เวลาของคนกับข้อที่เครื่องมือตรวจไม่ได้
วิธีเขียน Comment และการติดป้าย Blocking / Suggestion / Question / Nitpick ดูที่ [`review-comments.md`](review-comments.md)

## 0. ก่อนเริ่มอ่าน Code
- [ ] อ่าน Requirement / Acceptance Criteria ของ Issue ที่ MR อ้างถึง (เช่น `Closes RMS-142`)
- [ ] MR description บอกว่าเปลี่ยนอะไร ทำไม และทดสอบอย่างไร — **ตรวจว่า checkbox ที่ติ๊กไว้เป็นจริง**
- [ ] `[Auto]` Lint, typecheck, test และ SonarQube Quality Gate ผ่าน (หรือรู้ว่าทำไมไม่ผ่าน)
- [ ] ขนาด MR พอดีกับการ Review (แนะนำ < 400 บรรทัด) ถ้าใหญ่เกินให้ขอแยก MR

## 1. Business Logic
- [ ] ทำงานตาม Acceptance Criteria ครบทุกข้อ (ค่า default, ขอบเขต, ลำดับการเรียง, จำนวนสูงสุด)
- [ ] กฎทางธุรกิจตรงกับของเดิม เช่น สถานะ `PENDING → APPROVED | REJECTED` เท่านั้น, `APPROVED`/`REJECTED` เป็นสถานะสุดท้าย (`request.rules.ts`)
- [ ] ใช้ Business Rule / Constant ที่มีอยู่แล้ว (`REQUEST_LIMITS`, `isFinalStatus()`, `decideReview()`) แทนการเขียนใหม่

## 2. Correctness
- [ ] Edge cases: ค่าว่าง, whitespace, `0`, ค่าติดลบ, ค่าเกินขอบเขต, list ว่าง, ขอบเขตวัน/เวลา (`<` vs `<=`)
- [ ] เวลาใช้ `Clock` ที่ inject เข้ามา ไม่ใช่ `Date.now()` / `new Date()` ใน business logic (Test ได้แน่นอน — Module 2)
- [ ] Concurrency: การเปลี่ยนสถานะใช้ conditional update (`applyReview()`) ไม่ใช่ read-then-write
- [ ] `[Auto]` Type ถูกต้อง ไม่มี `any` / `as` ที่ซ่อน bug

## 3. Readability
- [ ] ชื่อตัวแปร / ฟังก์ชันบอกความหมาย (`waitedHours` ไม่ใช่ `t`, `overdueRequests` ไม่ใช่ `res`)
- [ ] ไม่มี Magic Number — ใช้ Named Constant (`MS_PER_DAY`, `OVERDUE_LIMITS.MAX_RESULTS`)
- [ ] เงื่อนไขซ้อนไม่ลึก (ใช้ guard clause / early return)
- [ ] Comment อธิบาย "ทำไม" ไม่ใช่ทวนว่า Code ทำอะไร

## 4. Maintainability & Design
- [ ] Single Responsibility: Controller (HTTP) → Service (workflow + permission) → Repository (database) — Service ไม่เรียก Prisma ตรง
- [ ] ไม่มี Duplicated Code ที่ควรรวม; ไม่มี abstraction เกินความจำเป็น (YAGNI)
- [ ] `[Auto]` Cognitive Complexity ไม่สูงเกิน (SonarQube `S3776` ใน Profile "Sonar way extended" ขึ้นไป)
- [ ] ไม่มี Code ที่ไม่ได้ใช้ (ตัวแปร, import, method) และไม่มี `TODO` ที่ไม่มี Issue รองรับ

## 5. Error Handling
- [ ] Input ที่ผิด → **400** พร้อมข้อความต่อ field (`{ message: 'Validation failed', errors: { field: '…' } }`) ไม่ใช่ 500 หรือ 200 เงียบ ๆ
- [ ] ใช้ Exception ที่สื่อความหมาย (`NotFoundException`, `ConflictException`, `ForbiddenException`) ตาม API contract
- [ ] Error จากระบบภายนอก (เช่น webhook) ไม่ทำให้ Flow หลักพัง — ดูแบบอย่างใน `ReviewNotifier`
- [ ] ไม่กลืน Error (empty `catch`) และไม่ส่ง stack trace ออกไปให้ client

## 6. Performance
- [ ] Filter / sort / limit ทำใน Database ไม่ใช่โหลดทั้งตารางมา filter ใน JavaScript
- [ ] ไม่มี N+1 query (เรียก DB ใน loop) — ใช้ `include` / `select` / `groupBy`
- [ ] Endpoint ที่คืน list มี pagination หรือ limit
- [ ] Query ใช้ Index ที่มีอยู่ (`schema.prisma`: `@@index([status, createdAt])` ฯลฯ) — ถ้าไม่ ให้พิจารณาเพิ่ม Migration
- [ ] ลองกับข้อมูลจำนวนมาก (`npm run db:seed:perf` — 10,000 requests) เมื่อ MR แตะ query (Module 8)

## 7. Security
- [ ] Endpoint ใหม่ตรวจ **authentication + authorization ที่ backend** (`@Roles()` + ตรวจใน Service) ไม่พึ่งการซ่อนปุ่มใน UI
- [ ] User เห็นเฉพาะข้อมูลของตัวเอง (`requestScopeFor()`, `canViewRequest()`) — ไม่เปิดเผยข้อมูลของคนอื่น
- [ ] Input ถูก validate ที่ API (DTO + class-validator + `whitelist`) และมีขอบเขตบน (ป้องกันการขอข้อมูลมหาศาล)
- [ ] Response ผ่าน mapper (`toRequestResponse()`) — ไม่ส่ง entity / `passwordHash` / field ภายในออกไป
- [ ] ไม่มี secret / credential / token ใน code, log, test หรือ screenshot
- [ ] Query ใช้ ORM / parameterized (ไม่ต่อ string SQL)

## 8. Testing
- [ ] มี Test สำหรับพฤติกรรมใหม่และ bug ที่แก้ (unit สำหรับ rule/service, e2e สำหรับ HTTP status / validation / สิทธิ์)
- [ ] มี **Negative / Security Regression Test** (USER → 403, input ผิด → 400) ไม่ใช่แค่ happy path
- [ ] Test ตรวจ behaviour ไม่ผูกกับ implementation detail (Module 3) และไม่ขึ้นกับเวลาจริง
- [ ] `[Auto]` Test ทั้งหมดผ่าน (`npm test`, `npm run test:e2e`, `flutter test`) และ Coverage บน New Code ≥ 80% (Quality Gate)

## 9. Accessibility (เมื่อ MR แตะ UI)
- [ ] Input มี label ที่ผูกกับ field (`<label htmlFor>` / `getByLabelText` ใช้ได้) — Flutter: `labelText`
- [ ] Error / status ประกาศด้วย `role="alert"` / `role="status"`; ปุ่มมีชื่อที่อ่านได้ (`aria-label` สำหรับปุ่ม icon)
- [ ] ใช้งานด้วย keyboard ได้ และสีมี contrast เพียงพอ (Design tokens ของ RMS)
- [ ] `[Auto]` ESLint `jsx-a11y` ผ่าน (Web)

## 10. พร้อม Merge หรือยัง
- [ ] Blocking comments ถูกแก้และ thread ถูก resolve แล้ว
- [ ] Test + Lint + Quality Gate ผ่านหลังการแก้ครั้งล่าสุด
- [ ] Migration / config / เอกสาร อัปเดตครบ (ถ้ามี)
- [ ] ผู้ Review อย่างน้อย 1 คน Approve (GitLab Free: การ Approve เป็น optional — ทีมต้องตกลงกติกาเอง)
