# Module 1 — Unit Testing

เป้าหมาย: เขียน Unit Test ให้ Business Logic ที่ไม่ผูกกับ Framework / Database / UI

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
