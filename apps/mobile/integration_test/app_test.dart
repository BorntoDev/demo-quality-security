// CASE 8 — Flutter integration_test: เปิดแอปจริง Login ผ่าน API จริง แล้วต้องเห็น Dashboard
// ขั้นตอน: training/module-03/8_case_e2e_flutter_integration_test.md
//
// เตรียม: ระบบต้องรันและ Seed แล้ว (ดู Case 7)
// รัน (ใน apps/mobile):
//   flutter test integration_test/app_test.dart -d flutter-tester --dart-define=API_BASE_URL=http://127.0.0.1:4000/api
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

    // Assert: ต้องอยู่ที่ Dashboard จริง
    // 1) หัวข้อ 'Welcome back' ของหน้า Login ต้องหายไป  2) ต้องเห็นข้อความบน Dashboard ของ user@example.com (Seed)
    // ลองทำ (Case 8): รันด้วย --dart-define=E2E_PASSWORD=wrong-password → Fail ที่บรรทัดนี้ → รันใหม่ด้วยรหัสถูก → Pass
    expect(find.text('Welcome back'), findsNothing);
    expect(find.text('Welcome back, Uma'), findsOneWidget);
  });
}
