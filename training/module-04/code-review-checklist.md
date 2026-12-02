# Code Review Checklist

ใช้ระหว่าง Review Merge Request — ไม่จำเป็นต้องครบทุกข้อในทุก MR

## Correctness
- [ ] ทำงานตาม requirement / acceptance criteria
- [ ] จัดการ edge cases (ค่าว่าง, whitespace, ค่าเกินขอบเขต, list ว่าง)
- [ ] Error ถูกจัดการและแสดงข้อความที่ผู้ใช้เข้าใจได้

## Design & Readability
- [ ] ชื่อตัวแปร / ฟังก์ชันสื่อความหมาย
- [ ] ฟังก์ชันสั้น ทำหน้าที่เดียว; business logic ไม่ปนกับ UI หรือ HTTP layer
- [ ] ไม่มี duplicated code / magic numbers
- [ ] ไม่มี abstraction เกินความจำเป็น

## Testing
- [ ] มี test สำหรับพฤติกรรมใหม่ / bug ที่แก้
- [ ] Test ตรวจสอบ behaviour ไม่ผูกกับ implementation detail
- [ ] Test ทั้งหมดผ่าน (`npm test`, `flutter test`)

## Security
- [ ] Endpoint ใหม่ตรวจ authentication + authorization ที่ backend (ไม่พึ่งการซ่อนปุ่ม)
- [ ] Input ถูก validate ที่ API (DTO + `whitelist`)
- [ ] ไม่ส่งข้อมูลอ่อนไหวออกไป (เช่น `passwordHash`, stack trace)
- [ ] ไม่มี secret / credential ใน source code หรือ log
- [ ] Query ใช้ ORM / parameterized (ไม่ต่อ string SQL)

## Operability
- [ ] Log เพียงพอสำหรับ debug (ไม่ log password / token)
- [ ] Migration ถูกสร้างเมื่อแก้ schema
- [ ] Lint / typecheck / build ผ่าน
