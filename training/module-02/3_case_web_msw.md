# Case 3 — Web: Mock HTTP ด้วย MSW + ควบคุมเวลาและ Env (Track Web · หัวข้อ 2.2)

| | |
|---|---|
| **ทดสอบอะไร** | **A.** `requestsApi` → `apiRequest()` → `fetch` ของจริง โดย **MSW** ดักที่ระดับ Network: Query ว่างไม่ถูกส่ง · `create()` ส่ง JSON ที่ trim แล้ว · 400 → `ApiError` พร้อม `fieldErrors` · 500 → ซ่อนรายละเอียด Server แต่เก็บ `requestId` · Network พัง → status `0` · **B.** เวลา: `readSessionUser(token, now)` รับ `now` เป็น parameter (หมดอายุพอดีวินาที `exp` = ไม่ผ่าน) + `vi.useFakeTimers` เมื่อไม่ส่ง `now` · Env: `backendUrl()` / `sessionCookieOptions()` กับ `vi.stubEnv` |
| **ไฟล์ Test** (copy เข้า App) | `training/module-02/solutions/web/requests-api.msw.test.ts` → `apps/web/src/features/requests/api.msw.test.ts` · `training/module-02/solutions/web/time-and-env.test.ts` → `apps/web/src/lib/time-and-env.test.ts` |
| **ตัวอย่างที่มีอยู่แล้ว** | `apps/web/src/test/msw-server.ts` + `setup.ts` (`onUnhandledRequest: 'error'`) · `request-detail-view.test.tsx` (MSW กับ Component) · `create-request-form.api.test.tsx` (ส่ง `onSubmit` เป็น Mock — Module 3 Case 3) |
| **โค้ดที่ถูกทดสอบ** | `apps/web/src/features/requests/api.ts` · `apps/web/src/lib/http.ts` · `apps/web/src/features/auth/session.ts` · `apps/web/src/lib/backend.ts` |
| **รัน** | `cd apps/web && npx vitest run api.msw time-and-env` |

> `npm ci` ใน `apps/web` (Node 24+) ไม่ต้องรัน API / Database

## 3 วิธี Mock HTTP ใน Web — เลือกตามสิ่งที่อยากทดสอบ

| วิธี | ตัวอย่าง | โค้ดที่ได้รันจริง | ใช้เมื่อ |
|---|---|---|---|
| **MSW** (ดัก Network) | `server.use(http.get('*/api/requests/7', () => HttpResponse.json(...)))` | Component + `requestsApi` + `apiRequest` (URL, JSON, Error mapping) | ค่าเริ่มต้นของ Repo — ใกล้ของจริงที่สุด ไม่ผูกกับว่าเรียก `fetch` อย่างไร |
| **ส่ง Callback เป็น Prop** (DI ของ React) | `<CreateRequestForm onSubmit={vi.fn()} />` | แค่ Component | ทดสอบ UI state (Loading / Error) ล้วน ๆ |
| **`vi.mock` ทั้ง Module** | `vi.mock('@/features/requests/api', () => ({ requestsApi: { get: vi.fn() } }))` | แค่ Component — `apiRequest` ไม่ถูกรันเลย | เร็ว แต่ถ้า URL / Error mapping พัง Test ไม่รู้ · ผูกกับชื่อ Module/ฟังก์ชัน |

```ts
// แบบ vi.mock (ไม่แนะนำเป็นค่าเริ่มต้นใน Repo นี้ — แสดงเพื่อเปรียบเทียบ)
vi.mock('@/features/requests/api', () => ({ requestsApi: { get: vi.fn() } }));
vi.mocked(requestsApi.get).mockResolvedValue(buildRequest());

// แบบ MSW (ที่ Repo ใช้)
server.use(http.get('*/api/requests/7', () => HttpResponse.json(buildRequest())));
```

**Stub หรือ Mock ใน MSW?** Handler ที่แค่คืน Response = Stub · ถ้า Handler เก็บ `request` ไว้ให้ Test ตรวจ URL / body (`sentUrl`, `sentBody` ในไฟล์ A) = ใช้เป็น Mock

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | Copy 2 ไฟล์ (ที่ Root): `cp training/module-02/solutions/web/requests-api.msw.test.ts apps/web/src/features/requests/api.msw.test.ts` และ `cp training/module-02/solutions/web/time-and-env.test.ts apps/web/src/lib/time-and-env.test.ts` แล้วรันคำสั่งด้านบน | **Pass** — `Test Files  2 passed (2)` · `Tests  13 passed (13)` |
| 2 | **แก้ Test**: ใน `api.msw.test.ts` Test สุดท้าย (`reports a network failure as status 0`) ลบบรรทัด `server.use(http.get('*/api/dashboard/summary', () => HttpResponse.error()));` แล้วรัน `npx vitest run api.msw --reporter=verbose` | ยัง **Pass** 5/5 (!) แต่มี `stderr` — `[MSW] Error: intercepted a request without a matching request handler:` · `• GET /api/dashboard/summary` → `onUnhandledRequest: 'error'` ทำให้ `fetch` reject แล้ว `apiRequest` แปลงเป็น Network error เอง Test จึง **ผ่านด้วยเหตุผลผิด** (reporter ปกติไม่แสดง stderr ของ Test ที่ผ่าน — ต้องใช้ `--reporter=verbose`) |
| 3 | คืนค่า → รัน | **Pass** 13/13 |
| 4 | **แก้ App**: ใน `apps/web/src/lib/http.ts` เปลี่ยน `if (value !== undefined && value !== '') {` เป็น `if (value !== undefined) {` แล้วรัน | **Fail** 1 test — `sends filters as query parameters and leaves out empty ones` · `expected { page: '2', status: 'PENDING', …(1) } to deeply equal { page: '2', status: 'PENDING' }` (มี `search=` ว่างหลุดไป) |
| 5 | คืนค่า แล้ว **แก้ App**: ใน `readApiError()` เปลี่ยน `new ApiError(SERVER_ERROR_MESSAGE, …)` เป็น `new ApiError(body.message ?? SERVER_ERROR_MESSAGE, …)` แล้วรัน | **Fail** 1 test — `hides server details on 500…` · `expected ApiError: PrismaClientKnownRequestError .… { …(3) } to match object { …(3) }` → รายละเอียดภายใน Server หลุดถึงผู้ใช้ (Module 6) |
| 6 | คืนค่า แล้ว **แก้ App**: ใน `apps/web/src/features/auth/session.ts` เปลี่ยน `exp * 1000 <= now` เป็น `exp * 1000 < now` แล้วรัน | **Fail** 1 test — `rejects the token at the exact expiry second` · `expected { id: 2, …(3) } to be null` → ทดสอบขอบเวลาแบบนี้ได้เพราะ `now` เป็น parameter ไม่ต้องรอนาฬิกาจริง |
| 7 | คืนค่า → `npx vitest run` (ทั้ง Web) | **Pass** — `Tests  40 passed (40)` (เดิม 27) |
| 8 | (เสริม) เปิด `time-and-env.test.ts` — ทำไม `afterEach(() => vi.unstubAllEnvs())` สำคัญ และทำไม Test fake timers ต้อง `vi.useRealTimers()` ใน `finally` | ค่า env / นาฬิกาที่ stub ไว้ไม่คืนเอง จะรั่วไป Test ถัดไปในไฟล์เดียวกัน · ถ้าเลือกได้ ให้ส่ง `now` เป็น parameter (ไม่ต้อง stub อะไรเลย) |

**สิ่งที่ได้เรียนรู้:**

- MSW ทำให้ `apiRequest` ของจริงถูกรัน — จับ Bug ใน URL / Error mapping ได้ (ข้อ 4–5) ซึ่ง `vi.mock('@/features/requests/api')` จับไม่ได้
- `onUnhandledRequest: 'error'` ไม่ได้ทำให้ Test Fail เสมอ ถ้าโค้ด `catch` Network error เอง (ข้อ 2) → Test ที่คาดหวัง Error ต้องมี Handler ของตัวเองเสมอ และอ่าน stderr ด้วย
- เวลา: ส่ง `now` เป็น parameter (`readSessionUser(token, now = Date.now())`) ดีกว่า Fake timers · Env: อ่าน `process.env` *ตอนเรียกฟังก์ชัน* (ไม่ใช่ตอน import) ถึงจะ `vi.stubEnv` ได้

## เฉลย / คืนค่า

- เฉลยคือ 2 ไฟล์ใน `training/module-02/solutions/web/` — จบด้วย **Pass 13/13**
- คืนค่า App: `git checkout -- apps/web` → `git diff -- apps/web` ต้องว่าง
- ลบไฟล์ที่ copy: `rm apps/web/src/features/requests/api.msw.test.ts apps/web/src/lib/time-and-env.test.ts` (หรือเก็บไว้ทำ [Case 5](5_case_coverage_to_sonarqube.md) ข้อ 7 ก่อน)

---
ผลด้านบนใช้ Vitest 4.1.12, MSW 2.15, Node 24, Windows 11 (Git Bash) · ก่อนหน้า: [Case 2 — NestJS](2_case_nestjs_testing_module.md) · ถัดไป: [Case 4 — Flutter](4_case_flutter_mockclient_fake.md)
