// CASE 4 — Form Validation (Flutter): Title / Description required, whitespace-only, valid submit เรียก API 1 ครั้ง
// รัน: cd apps/mobile && flutter test test/features/requests/create_request_screen_validation_test.dart
// ขั้นตอน: training/module-03/4_case_flutter_form_validation.md
import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'package:rms_mobile/features/requests/domain/request_models.dart';
import 'package:rms_mobile/features/requests/presentation/create_request_screen.dart';

import '../../helpers/fakes.dart';
import '../../helpers/test_app.dart';

late StubRequestsRepository repository;

Future<void> pumpScreen(WidgetTester tester) async {
  await tester.pumpWidget(
    buildTestApp(const CreateRequestScreen(), requestsRepository: repository),
  );
}

Future<void> tapSubmit(WidgetTester tester) async {
  await tester.ensureVisible(find.text('Submit request'));
  await tester.tap(find.text('Submit request'));
  await tester.pump();
}

void main() {
  setUp(() {
    // onCreate ไม่ Complete — Form ค้างที่ Submitting หลังเรียก API
    repository = StubRequestsRepository(onCreate: () => Completer<RequestItem>().future);
  });

  // Test 1: Empty Title
  testWidgets('shows "Title is required" when title is empty', (tester) async {
    // Arrange
    await pumpScreen(tester);

    // Act
    await tester.enterText(find.widgetWithText(TextFormField, 'Description'), 'Needed for work');
    await tapSubmit(tester);

    // Assert
    // 👉 ลองทำ (Case 4): แก้ข้อความเป็น 'Title is required!' → Fail (Expected: exactly one matching candidate / Actual: _TextWidgetFinder:<Found 0 widgets ...>) → คืนค่า → Pass
    expect(find.text('Title is required'), findsOneWidget);
    expect(find.text('Description is required'), findsNothing);
  });

  // Test 2: Empty Description
  testWidgets('shows "Description is required" when description is empty', (tester) async {
    // Arrange
    await pumpScreen(tester);

    // Act
    await tester.enterText(find.widgetWithText(TextFormField, 'Title'), 'New laptop');
    await tapSubmit(tester);

    // Assert
    expect(find.text('Description is required'), findsOneWidget);
    expect(find.text('Title is required'), findsNothing);
  });

  // Test 3: Whitespace Input + Invalid Form
  testWidgets('does not call the API when form is invalid', (tester) async {
    // Arrange
    await pumpScreen(tester);

    // Act: Title มีเฉพาะ Space
    await tester.enterText(find.widgetWithText(TextFormField, 'Title'), '   ');
    await tester.enterText(find.widgetWithText(TextFormField, 'Description'), 'Needed for work');
    await tapSubmit(tester);

    // Assert
    // 👉 ลองทำ (Case 4): ลบ .trim() ใน validateTitle (lib/features/requests/domain/request_rules.dart) → Test นี้ Fail → ใส่คืน → Pass
    expect(find.text('Title is required'), findsOneWidget);
    expect(repository.createCalls, isEmpty);
  });

  // Test 4: Valid Form
  testWidgets('calls the API with form data when form is valid', (tester) async {
    // Arrange
    await pumpScreen(tester);

    // Act
    await tester.enterText(find.widgetWithText(TextFormField, 'Title'), 'New laptop');
    await tester.enterText(find.widgetWithText(TextFormField, 'Description'), 'Needed for work');
    await tapSubmit(tester);

    // Assert
    expect(repository.createCalls, [(title: 'New laptop', description: 'Needed for work')]);
  });
}
