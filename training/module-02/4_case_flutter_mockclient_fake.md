# Case 4 — Flutter: `MockClient`, Fake และ Mocktail (Track Mobile · หัวข้อ 2.2)

> **ยังไม่ได้รันจริง (Flutter 3.50.2)** — เครื่องที่เตรียมเอกสารมี Flutter 3.47.9 (Dart 3.13) แต่ Project ต้องการ Dart SDK `^3.14.0` จึงรัน `flutter test` ไม่ได้ · ผลในตาราง "ลองทำ" เป็น **ผลที่คาดว่าจะเห็น** ผู้สอนต้องรันยืนยันบนเครื่องที่มี Flutter 3.50.2 ก่อนวันสอน แล้วแก้ข้อความ Output ให้ตรง

| | |
|---|---|
| **ทดสอบอะไร** | **A.** `ApiClient` กับ `MockClient` (Stub): Network พัง (`ClientException`) → `ApiException` status `0` + `networkMessage` · 500 → `serverMessage` (ซ่อนรายละเอียด) · 401 → เรียก `onUnauthorized` 1 ครั้ง · **B.** `RequestsRepository.create()` ผ่าน `MockClient` ที่เก็บ Request ไว้ตรวจ (Mock): POST ค่าที่ trim แล้ว + `Authorization: Bearer …` · Logout แล้วไม่ส่ง Token (`InMemoryTokenStorage` = Fake) · **C.** `AppConfig.fromEnvironment()` — Android ใช้ `10.0.2.2` ที่เหลือใช้ `localhost` (`debugDefaultTargetPlatformOverride`) |
| **ไฟล์ Test** (copy เข้า App) | `training/module-02/solutions/mobile/api_client_mock_test.dart` → `apps/mobile/test/core/api_client_mock_test.dart` |
| **ตัวอย่างที่มีอยู่แล้ว** | `apps/mobile/test/core/api_client_test.dart` (`MockClient`) · `test/helpers/fakes.dart` (`StubRequestsRepository extends Fake`) · `test/helpers/test_app.dart` (`FakeRequestsRepository` ผ่าน `Provider`) |
| **โค้ดที่ถูกทดสอบ** | `apps/mobile/lib/core/network/api_client.dart` · `lib/features/requests/data/requests_repository.dart` · `lib/core/storage/token_storage.dart` · `lib/core/config/app_config.dart` |
| **รัน** | `cd apps/mobile && flutter test test/core/api_client_mock_test.dart` |

## DI ใน Flutter Repo นี้ — ไม่ใช้ Mock library

| Layer | Production | Test | ชนิด |
|---|---|---|---|
| HTTP | `ApiClient(httpClient: http.Client())` | `ApiClient(httpClient: MockClient((request) async => http.Response(...)))` จาก `package:http/testing.dart` | Stub (คืน Response) / Mock (เก็บ `request` ไว้ตรวจ) |
| Token | `SecureTokenStorage` (Keychain / Keystore) | `InMemoryTokenStorage('abc.def.ghi')` | Fake |
| Repository → Screen | `Provider<RequestsRepository>.value(value: RequestsRepository(api))` | `StubRequestsRepository extends Fake implements RequestsRepository` | Stub (method ที่ไม่ override จะ throw `UnimplementedError`) |
| Environment | `--dart-define=API_BASE_URL=…` / `defaultTargetPlatform` | `debugDefaultTargetPlatformOverride = TargetPlatform.android` (+ reset ใน `tearDown`) | — |
| เวลา | ไม่มี `DateTime.now()` ใน `lib/` (เวลามาจาก API) | — | ถ้าต้องใช้: inject `DateTime Function() now` หรือใช้ `package:clock` + `withClock(Clock.fixed(...))` |

ข้อดี: ไม่มี dependency เพิ่ม, Fake ที่ `implements` interface จริงจะ compile error ทันทีถ้า signature เปลี่ยน

## ลองทำ (ผลที่คาดว่าจะเห็น — ยังไม่ได้รันจริง)

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | `cp training/module-02/solutions/mobile/api_client_mock_test.dart apps/mobile/test/core/` แล้วรันคำสั่งด้านบน | **Pass** — `+7: All tests passed!` |
| 2 | **แก้ App**: ใน `api_client.dart` ลบ `on http.ClientException { throw const ApiException(ApiException.networkMessage); }` แล้วรัน | **Fail** 1 test — `turns a network failure into ApiException with status 0` (ได้ `ClientException` แทน `ApiException`) |
| 3 | คืนค่า แล้ว **แก้ App**: ใน `_toException()` ลบ `if (statusCode >= 500) { … }` แล้วรัน | **Fail** 1 test — `hides server details on 500` (message กลายเป็น `PrismaClientKnownRequestError`) |
| 4 | คืนค่า แล้ว **แก้ App**: ใน `requests_repository.dart` เปลี่ยน `'title': title.trim()` เป็น `'title': title` แล้วรัน | **Fail** 1 test — `POSTs trimmed values with the Bearer token` |
| 5 | คืนค่า แล้ว **แก้ Test**: ลบ `tearDown(() => debugDefaultTargetPlatformOverride = null);` แล้วรัน | คาดว่ายัง Pass ในไฟล์นี้ แต่ค่า override ค้างไปยัง Test ถัดไปใน Isolate เดียวกัน → คุยกันเรื่อง "คืนค่า Global ทุกครั้ง" (เทียบ `vi.unstubAllEnvs()` ใน Case 3) |
| 6 | คืนค่า → `flutter test` (ทั้ง Mobile) | **Pass** ทั้งหมด |

**สิ่งที่ได้เรียนรู้:** `ApiClient` รับ `http.Client` ทาง constructor → `MockClient` แทน Network ได้โดยไม่ต้องมี Mock library · Stub/Mock ต่างกันที่ "Test ตรวจ request ที่ส่งออกไปหรือไม่" · `extends Fake implements X` ทำให้ method ที่ไม่ได้ตั้งใจเรียกจะ throw ทันที (Test พังเสียงดังแทนที่จะเงียบ)

## แบบเดียวกันด้วย Mocktail (ตาม Outline — Repo ไม่ได้ใช้)

Mocktail = Mock library ที่ไม่ต้อง Code generation — ใช้เมื่ออยากได้ `verify(...)` / `when(...)` แบบ Moq / NSubstitute · **ต้องเพิ่ม** `mocktail` ใน `dev_dependencies` ก่อน (`flutter pub add --dev mocktail`) — snippet นี้ยังไม่ได้รันจริง

```dart
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:rms_mobile/features/requests/data/requests_repository.dart';
import 'package:rms_mobile/features/requests/domain/request_models.dart';
import '../helpers/fakes.dart'; // buildRequest()

class MockRequestsRepository extends Mock implements RequestsRepository {}

void main() {
  test('stub with when(), verify the call with verify()', () async {
    final repository = MockRequestsRepository();
    when(() => repository.create(title: any(named: 'title'), description: any(named: 'description')))
        .thenAnswer((_) async => buildRequest());

    await repository.create(title: 'New laptop', description: 'Old one is slow'); // ปกติ: Screen เป็นคนเรียก

    verify(() => repository.create(title: 'New laptop', description: 'Old one is slow')).called(1);
  });
}
```

| | Repo นี้ (`MockClient` + Fake) | Mocktail |
|---|---|---|
| Dependency เพิ่ม | ไม่มี (`http` มี `testing.dart` อยู่แล้ว) | `mocktail` |
| ตรวจการเรียก | เก็บใส่ตัวแปร / List เอง (`createCalls`) | `verify(...).called(n)` |
| Method ที่ไม่ได้ stub | `Fake` → throw `UnimplementedError` | คืน `null` → มักพังเป็น `type 'Null' is not a subtype…` |
| เทียบกับ .NET | — | ใกล้ Moq `Setup` / `Verify` และ NSubstitute `Returns` / `Received` ([`training/dotnet/`](../dotnet/)) |

## Coverage ของ Flutter

```bash
cd apps/mobile && flutter test --coverage        # coverage/lcov.info
genhtml coverage/lcov.info -o coverage/html       # ต้องมี lcov (macOS: brew install lcov · Linux: apt install lcov)
```

SonarQube Community Build **ไม่มี Dart analyzer** — ไฟล์ `.dart` ไม่ถูก index และ `sonar.dart.lcov.reportPaths` ใน `sonar-project.properties` จะไม่ถูกใช้ (ต้อง Developer Edition ขึ้นไป หรือ SonarQube Cloud) → Track Flutter ดู Coverage จาก HTML ในเครื่อง (Windows ไม่มี `genhtml` ในตัว — ใช้ VS Code extension "Coverage Gutters" อ่าน `lcov.info` แทนได้) · รายละเอียดใน [Case 5](5_case_coverage_to_sonarqube.md)

## เฉลย / คืนค่า

- เฉลยคือ `training/module-02/solutions/mobile/api_client_mock_test.dart`
- คืนค่า: `git checkout -- apps/mobile` แล้ว `rm apps/mobile/test/core/api_client_mock_test.dart` → `git status --short apps` ต้องว่าง

---
**ยังไม่ได้รันจริง (Flutter 3.50.2)** · ก่อนหน้า: [Case 3 — Web](3_case_web_msw.md) · ถัดไป: [Case 5 — Coverage → SonarQube](5_case_coverage_to_sonarqube.md)
