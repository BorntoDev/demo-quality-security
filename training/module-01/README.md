# Module 1 — Unit Testing

เป้าหมาย: เขียน Unit Test ให้ Business Logic ที่ไม่ผูกกับ Framework / Database / UI

## Workshop (75 นาที) — The First Unit Test in a Real Project

ผู้สอนเริ่มที่ [instructor-guide.md](instructor-guide.md) (ลำดับเวลา, ตารางเปรียบเทียบเครื่องมือ, เกณฑ์เลือกโค้ดที่ควร Test ก่อน, กติกาตั้งชื่อ, Fallback)

| Case | หัวข้อ | Stack | ไฟล์ Test ที่ผู้เรียนสร้าง |
|---|---|---|---|
| [1](1_case_api_decide_review.md) | Approval rules `decideReview()` — AAA, Happy / Edge / Error, อ่าน Failed Output | API · Vitest | `apps/api/src/requests/domain/review.workshop.spec.ts` |
| [2](2_case_api_request_rules_boundaries.md) | `canTransition()` ตาราง 9 คู่ + `parseRequestCode()` Boundary values | API · Vitest | `apps/api/src/requests/domain/request.rules.workshop.spec.ts` |
| [3](3_case_api_permissions.md) | Permission ตาม Role / Ownership (`requestScopeFor` = กันข้อมูลรั่ว) | API · Vitest | `apps/api/src/requests/domain/request.permissions.workshop.spec.ts` |
| [4](4_case_web_request_form_validation.md) | `validateRequestForm()` ขอบ 150 / 2000 / 500 | Web · Vitest | `apps/web/src/features/requests/validation.workshop.test.ts` |
| [5](5_case_web_safe_redirect.md) | `safeRedirectPath()` กัน Open redirect + สิ่งที่ Unit Test ยังไม่จับ | Web · Vitest | `apps/web/src/features/auth/route-access.workshop.test.ts` |
| [6](6_case_flutter_request_rules.md) | `request_rules.dart` validators + `canReview()` (**ยังไม่ได้รันจริง — ต้องใช้ Flutter 3.50.2**) | Mobile · flutter_test | `apps/mobile/test/features/requests/request_rules_workshop_test.dart` |

| โฟลเดอร์ | เนื้อหา |
|---|---|
| `starters/` | ไฟล์ตั้งต้น (Test ตัวอย่าง AAA 1–3 ข้อ + `it.todo` / `skip`) — Path เหมือน `apps/<app>/` ให้ Copy ไปวางข้างโค้ดที่ทดสอบ |
| `solutions/` | เฉลย (Path เหมือนกัน) — API 64 tests, Web 43 tests, Mobile 17 tests |
| `scripts/verify-solutions.mjs` | `node training/module-01/scripts/verify-solutions.mjs` (ที่ Root) — Copy เฉลย API/Web เข้า `apps/` รัน Vitest แล้วลบทิ้งเสมอ · ไม่เขียนทับไฟล์ที่มีอยู่แล้ว |

ทำไมไฟล์ Test อยู่ใน `apps/` ไม่ใช่ `training/`: ใช้ `vitest.config.ts`, `tsconfig` และ Path alias ของ App จริงได้ทันทีโดยไม่ต้องติดตั้งอะไรเพิ่ม และเป็นตำแหน่งเดียวกับที่ทีมวาง Test ในงานจริง (ดูรายละเอียดใน Instructor Guide)

## Business logic ที่เตรียมไว้ให้ทดสอบ

### Backend (`apps/api`) — Vitest

| ไฟล์ | ฟังก์ชัน | หัวข้อที่สอนได้ |
|---|---|---|
| `src/requests/domain/review.ts` | `decideReview()` | Approval rules, ผลลัพธ์แบบ `{ ok, error }`, เวลา (`now`) เป็น parameter |
| `src/requests/domain/request.rules.ts` | `canTransition()`, `isFinalStatus()`, `formatRequestCode()`, `parseRequestCode()` | Status transition, Boundary values, Equivalence partitioning |
| `src/requests/domain/request.permissions.ts` | `canViewRequest()`, `canReviewRequest()`, `canCreateRequest()`, `requestScopeFor()` | Permission checking ตาม Role / Ownership |
| `src/requests/dto/*.dto.ts` | class-validator DTO | Request validation (ทดสอบด้วย `plainToInstance` + `validate`) |
| `src/common/pagination/pagination.ts` | `toSkipTake()`, `buildPageMeta()` | Edge cases (total = 0, หน้าสุดท้าย) |
| `src/common/validation/validation.ts` | `flattenValidationErrors()` | Data transformation |
| `src/common/auth/auth-user.ts` | `toAuthUser()` | Input ที่ไม่ถูกต้อง (claims ผิดรูปแบบ) |
| `src/common/auth/jwt-auth.guard.ts` | `extractBearerToken()` | String parsing |

### Web (`apps/web`) — Vitest

| ไฟล์ | ฟังก์ชัน |
|---|---|
| `src/features/requests/validation.ts` | `validateRequestForm()`, `validateRejectionReason()` |
| `src/features/auth/route-access.ts` | `requiredRoleFor()`, `canAccessPath()`, `safeRedirectPath()` (กัน open redirect) |
| `src/features/auth/session.ts` | `readSessionUser(token, now)` — inject เวลาได้ |
| `src/features/requests/parse-request-id.ts` | `parseRequestId()` |

### Mobile (`apps/mobile`) — flutter_test

| ไฟล์ | ฟังก์ชัน |
|---|---|
| `lib/features/requests/domain/request_rules.dart` | `validateTitle()`, `validateDescription()`, `validateRejectionReason()`, `canReview()` |
| `lib/features/auth/domain/login_validators.dart` | `validateEmail()`, `validatePassword()` |
| `lib/features/requests/domain/request_models.dart` | `RequestItem.fromJson()`, `RequestStatus.fromJson()` |

## Baseline tests ที่มีอยู่แล้ว (ตัวอย่างรูปแบบ)

- `apps/api/src/requests/domain/review.spec.ts`
- `apps/api/src/requests/domain/request.permissions.spec.ts`
- `apps/web/src/features/requests/validation.test.ts`
- `apps/web/src/features/auth/route-access.test.ts`
- `apps/mobile/test/features/requests/request_rules_test.dart`

## คำสั่ง

```bash
cd apps/api    && npm test            # หรือ npm run test:watch
cd apps/web    && npm test
cd apps/mobile && flutter test
```

## กติกาทางธุรกิจ (ใช้ออกแบบ Test Case)

- Title: บังคับ, ไม่รับ whitespace อย่างเดียว, ยาวไม่เกิน 150 ตัวอักษร
- Description: บังคับ, ไม่รับ whitespace อย่างเดียว, ยาวไม่เกิน 2000 ตัวอักษร
- Rejection reason: บังคับเมื่อ Reject, ยาวไม่เกิน 500 ตัวอักษร
- Status: `PENDING → APPROVED` หรือ `PENDING → REJECTED` เท่านั้น; APPROVED / REJECTED เป็นสถานะสุดท้าย
- USER สร้างคำร้องได้ และเห็นเฉพาะของตัวเอง; ADMIN เห็นทั้งหมด และ Approve/Reject ได้เฉพาะ PENDING
