// Baseline widget test: checks what the user sees, not the widget's internal state.
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'package:rms_mobile/features/requests/presentation/create_request_screen.dart';

import '../../helpers/test_app.dart';

void main() {
  testWidgets('shows "Title is required" and does not call the API when the title is empty', (
    tester,
  ) async {
    final repository = FakeRequestsRepository();
    await tester.pumpWidget(
      buildTestApp(const CreateRequestScreen(), requestsRepository: repository),
    );

    await tester.enterText(find.widgetWithText(TextFormField, 'Description'), 'Needed for work');
    await tester.ensureVisible(find.text('Submit request'));
    await tester.tap(find.text('Submit request'));
    await tester.pump();

    expect(find.text('Title is required'), findsOneWidget);
    expect(repository.createCalls, isEmpty);
  });
}
