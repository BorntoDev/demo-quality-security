# Module 3 — Frontend & Mobile Testing

## เครื่องมือที่ติดตั้งไว้แล้ว

| ประเภท | Web (`apps/web`) | Mobile (`apps/mobile`) |
|---|---|---|
| Component / Widget | Vitest + React Testing Library + user-event + jest-dom | `flutter_test` |
| Mock API | MSW (`src/test/msw-server.ts`) | `MockClient`, `FakeRequestsRepository` |
| E2E | Playwright (`e2e/`, `playwright.config.ts` — desktop + mobile viewport) | `integration_test/app_test.dart` |

```bash
cd apps/web && npm test                    # component tests
cd apps/web && npx playwright install chromium && npm run test:e2e   # ต้องรันระบบก่อน
cd apps/mobile && flutter test
cd apps/mobile && flutter test integration_test -d <device> --dart-define=API_BASE_URL=http://10.0.2.2:4000/api
```

## พฤติกรรมที่เตรียมไว้ให้ทดสอบ

| หัวข้อ | Web | Mobile |
|---|---|---|
| Form validation (`Title is required`, whitespace, field-level error, ไม่เรียก API) | `features/requests/components/create-request-form.tsx` | `features/requests/presentation/create_request_screen.dart` |
| Conditional rendering (ปุ่ม Approve/Reject เฉพาะ ADMIN + PENDING) | `request-detail-view.tsx`, `review-panel.tsx` | `request_detail_screen.dart`, `widgets/review_actions.dart` |
| Loading / Success / Error / Empty | `request-list-view.tsx`, `request-detail-view.tsx`, `lib/use-api-query.ts` | `request_list_screen.dart` (`AsyncState`) |
| ปุ่ม disabled ระหว่าง submit | `CreateRequestForm`, `ReviewPanel`, `LoginForm` | `CreateRequestScreen`, `ReviewActions`, `LoginScreen` |
| Error จาก API แสดงข้อความที่เข้าใจได้ | `lib/http.ts` (`ApiError`) | `core/network/api_client.dart` (`ApiException`) |

### Query ที่แนะนำ (ทดสอบพฤติกรรม ไม่ผูกกับ CSS / state ภายใน)

```ts
screen.getByLabelText('Title')
screen.getByRole('button', { name: 'Submit request' })
screen.getByRole('alert')                  // validation error / API error
screen.getByRole('status')                 // loading
screen.queryByRole('button', { name: 'Approve' })  // ต้องเป็น null สำหรับ USER
```

```dart
find.widgetWithText(TextFormField, 'Title')
find.text('Submit request')
find.text('Title is required')
```

## E2E Flow (Workshop)

```text
Login as User → Create Request → Logout → Login as Admin → Approve Request → Verify Approved Status
```

- Demo accounts: `user@example.com`, `admin@example.com` (password = `SEED_DEMO_PASSWORD`)
- Baseline: `apps/web/e2e/smoke.spec.ts` (login + ห้ามเข้า /admin) — Flow เต็มเป็นงานใน Workshop

## Demo: Test Behavior, Not Implementation Detail

โฟลเดอร์ [`refactoring-demo/`](refactoring-demo/) เป็น project เล็ก ๆ แยกจาก application หลัก

| ไฟล์ | เนื้อหา |
|---|---|
| `src/before/CreateRequestForm.tsx` | **Before** — validation ด้วย boolean `isValid` |
| `src/after/CreateRequestForm.tsx` | **After** — error object แยกตาม field (`{ title?: string; description?: string }`) |
| `src/CreateRequestForm.test.tsx` | Behaviour tests ชุดเดียว รันกับทั้ง 2 เวอร์ชัน → **ผ่านทั้งคู่** |
| `src/implementation-detail.test.tsx` | Anti-pattern (skip ไว้) — หา class `.error-text` → ผ่านกับ Before แต่ **พังกับ After** ทั้งที่ผู้ใช้เห็นเหมือนกัน |

```bash
cd training/module-03/refactoring-demo
npm install
npm test          # 4 passed, 2 skipped
```

ลำดับการสอนที่แนะนำ: รัน test (ผ่าน) → เปิด Before/After เปรียบเทียบ → เอา `.skip` ออกจาก anti-pattern แล้วรันอีกครั้ง (After fail) → อภิปรายว่าทำไม behaviour test จึงทนต่อ refactoring

Application หลักใช้รูปแบบ **After** อยู่แล้ว (`apps/web/src/features/requests/components/create-request-form.tsx`)
