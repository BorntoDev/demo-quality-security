// CASE 6 — Mock Service & Async (Flutter): Submitting… + disabled, Success เปิดหน้า Detail, Error Banner, ไม่ Submit ซ้ำ
// รัน: cd apps/mobile && flutter test test/features/requests/create_request_screen_api_test.dart
// ขั้นตอน: training/module-03/6_case_flutter_mock_service_async.md — Repository เป็น Stub (test/helpers/fakes.dart)
import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'package:rms_mobile/core/network/api_exception.dart';
import 'package:rms_mobile/features/requests/domain/request_models.dart';
import 'package:rms_mobile/features/requests/presentation/create_request_screen.dart';

import '../../helpers/fakes.dart';

Future<void> pumpScreen(WidgetTester tester, StubRequestsRepository repository) async {
  await tester.pumpWidget(
    buildAppWithAuth(
      const CreateRequestScreen(),
      auth: await signedInAs(userAccount),
      requestsRepository: repository,
    ),
  );
}

Future<void> fillValidForm(WidgetTester tester) async {
  await tester.enterText(find.widgetWithText(TextFormField, 'Title'), 'New laptop');
  await tester.enterText(find.widgetWithText(TextFormField, 'Description'), 'Needed for work');
}

Future<void> tapButton(WidgetTester tester, String label) async {
  await tester.ensureVisible(find.text(label));
  await tester.tap(find.text(label));
  await tester.pump();
}

/// อ่าน FilledButton ที่มีข้อความ label เพื่อตรวจว่า Enabled หรือไม่
FilledButton buttonWithLabel(WidgetTester tester, String label) =>
    tester.widget<FilledButton>(find.widgetWithText(FilledButton, label));

void main() {
  // 1) Loading State
  testWidgets('disables Submit button while submitting', (tester) async {
    // Arrange
    final pending = Completer<RequestItem>();
    final repository = StubRequestsRepository(onCreate: () => pending.future);
    await pumpScreen(tester, repository);
    await fillValidForm(tester);

    // Act
    await tapButton(tester, 'Submit request');

    // Assert: Future ยังไม่ Complete จึงอยู่ใน Loading State
    // 👉 ลองทำ (Case 6): พิมพ์ 'Submitting...' (จุด 3 ตัว แทน …) → Fail (Found 0 widgets with text "Submitting...") → คืนค่า
    // 👉 ลองทำ (Case 6): ใน create_request_screen.dart เปลี่ยน onPressed: _isSubmitting ? null : _submit เป็น onPressed: _submit → Fail (enabled) → แก้คืน
    expect(find.text('Submitting…'), findsOneWidget);
    expect(buttonWithLabel(tester, 'Submitting…').enabled, isFalse);
  });

  // 2) Success State
  testWidgets('opens the request detail after a successful submit', (tester) async {
    // Arrange
    final repository = StubRequestsRepository(
      onCreate: () async => buildRequest(),
      onGetById: (_) async => buildRequest(),
    );
    await pumpScreen(tester, repository);
    await fillValidForm(tester);

    // Act
    await tapButton(tester, 'Submit request');
    await tester.pumpAndSettle(); // รอ Navigation และการโหลดหน้า Request Detail

    // Assert
    expect(find.text('Request submitted. An admin will review it soon.'), findsOneWidget);
    expect(find.text('New laptop for development'), findsOneWidget);
  });

  // 3) Error State
  testWidgets('shows the error message when the API fails', (tester) async {
    // Arrange
    final repository = StubRequestsRepository(
      onCreate: () async => throw const ApiException(ApiException.serverMessage, statusCode: 500),
    );
    await pumpScreen(tester, repository);
    await fillValidForm(tester);

    // Act
    await tapButton(tester, 'Submit request');
    await tester.pump(); // Rebuild หลัง Future Complete ด้วย Error

    // Assert
    // 👉 ลองทำ (Case 6): ลบบรรทัด MessageBanner.error(_error!) ใน create_request_screen.dart → Fail → ใส่คืน
    expect(find.text(ApiException.serverMessage), findsOneWidget);
    expect(buttonWithLabel(tester, 'Submit request').enabled, isTrue);
  });

  // 4) Duplicate Submit
  testWidgets('calls the API only once when Submit is tapped repeatedly', (tester) async {
    // Arrange
    final pending = Completer<RequestItem>();
    final repository = StubRequestsRepository(onCreate: () => pending.future);
    await pumpScreen(tester, repository);
    await fillValidForm(tester);

    // Act: แตะซ้ำระหว่าง Loading
    await tapButton(tester, 'Submit request');
    await tapButton(tester, 'Submitting…');

    // Assert
    // 👉 ลองทำ (Case 6): ใน create_request_screen.dart ลบ `if (_isSubmitting) return;` และเปลี่ยน onPressed เป็น _submit → Fail (length 2) → แก้คืน
    expect(repository.createCalls, hasLength(1));
  });

  // Supplementary
  testWidgets('allows retry after the API fails', (tester) async {
    // Arrange: ครั้งแรก Error ครั้งที่สอง Success
    var attempt = 0;
    final repository = StubRequestsRepository(
      onCreate: () async {
        attempt++;
        if (attempt == 1) {
          throw const ApiException(ApiException.serverMessage, statusCode: 500);
        }
        return buildRequest();
      },
      onGetById: (_) async => buildRequest(),
    );
    await pumpScreen(tester, repository);
    await fillValidForm(tester);

    // Act: Submit ครั้งแรก (Error) แล้ว Retry
    await tapButton(tester, 'Submit request');
    await tester.pump();
    expect(find.text(ApiException.serverMessage), findsOneWidget);
    await tapButton(tester, 'Submit request');
    await tester.pumpAndSettle();

    // Assert
    expect(find.text('Request submitted. An admin will review it soon.'), findsOneWidget);
    expect(repository.createCalls, hasLength(2));
  });
}
