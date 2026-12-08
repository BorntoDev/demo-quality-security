// CASE 8 — Flutter integration_test: Login ผ่าน API จริง แล้วตรวจว่าเห็น Dashboard
// หมายเหตุ: Assertion ด้านล่างเป็น False Positive โดยตั้งใจ — ขั้นตอนแก้: training/module-03/8_case_e2e_flutter_integration_test.md
//
// Integration test skeleton (Module 3) — runs the real app against the real API.
//
//   docker compose up -d && docker compose run --rm api-tools npm run db:seed
//   flutter test integration_test -d <device-id> \
//     --dart-define=API_BASE_URL=http://10.0.2.2:4000/api   # Android emulator
//
// Workshop flow to add: create request -> log out -> log in as admin -> approve -> verify.
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart';

import 'package:rms_mobile/app.dart';
import 'package:rms_mobile/core/config/app_config.dart';
import 'package:rms_mobile/core/network/api_client.dart';
import 'package:rms_mobile/core/storage/token_storage.dart';
import 'package:rms_mobile/features/auth/data/auth_repository.dart';
import 'package:rms_mobile/features/auth/presentation/auth_controller.dart';
import 'package:rms_mobile/features/requests/data/requests_repository.dart';

const _password = String.fromEnvironment('E2E_PASSWORD', defaultValue: 'Password123!');

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('a user can log in and see the dashboard', (tester) async {
    final config = AppConfig.fromEnvironment();
    final tokenStorage = InMemoryTokenStorage();
    final api = ApiClient(baseUrl: config.apiBaseUrl, tokenStorage: tokenStorage);
    final auth = AuthController(AuthRepository(api, tokenStorage));

    await tester.pumpWidget(
      RmsApp(authController: auth, requestsRepository: RequestsRepository(api)),
    );
    await auth.restoreSession();
    await tester.pumpAndSettle();

    await tester.enterText(find.widgetWithText(TextFormField, 'Email'), 'user@example.com');
    await tester.enterText(find.widgetWithText(TextFormField, 'Password'), _password);
    await tester.tap(find.text('Log in'));
    await tester.pumpAndSettle();

    // ลองทำ (Case 8): รันด้วย --dart-define=E2E_PASSWORD=wrong → ยัง Pass! เพราะหน้า Login ก็มีหัวข้อ 'Welcome back'
    //    → เปลี่ยนเป็น Assertion ที่เจาะจง (ดูเฉลยใน Case 8) → Password ผิด = Fail, Password ถูก = Pass
    expect(find.textContaining('Welcome back'), findsOneWidget);
  });
}
