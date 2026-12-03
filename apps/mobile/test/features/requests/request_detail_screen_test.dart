// CASE 5 — Conditional Rendering (Flutter): Role × Status → Approve/Reject เห็นเฉพาะ Admin + Pending
// รัน: cd apps/mobile && flutter test test/features/requests/request_detail_screen_test.dart
// ขั้นตอน: training/module-03/5_case_flutter_conditional_rendering.md — กฎอยู่ที่ canReview() ใน request_rules.dart
import 'package:flutter_test/flutter_test.dart';

import 'package:rms_mobile/features/auth/domain/app_user.dart';
import 'package:rms_mobile/features/requests/domain/request_models.dart';
import 'package:rms_mobile/features/requests/presentation/request_detail_screen.dart';

import '../../helpers/fakes.dart';

// Arrange: Repository คืน Request ตาม Status ที่กำหนด แล้ว Render ภายใต้ Session ของ user
Future<void> pumpDetail(WidgetTester tester, AppUser user, RequestStatus status) async {
  final repository = StubRequestsRepository(onGetById: (_) async => buildRequest(status: status));
  await tester.pumpWidget(
    buildAppWithAuth(
      const RequestDetailScreen(requestId: 7),
      auth: await signedInAs(user),
      requestsRepository: repository,
    ),
  );
  // รอให้โหลดข้อมูลเสร็จก่อน Assert — ระหว่าง Loading ยังไม่มีปุ่มใดถูก Render
  await tester.pumpAndSettle();
}

void main() {
  // 1) User ต้องไม่เห็นปุ่ม Approve และ Reject (ทุก Status)
  for (final status in RequestStatus.values) {
    testWidgets('User does not see Approve and Reject buttons when status is ${status.label}', (
      tester,
    ) async {
      // Arrange
      await pumpDetail(tester, userAccount, status);

      // Assert
      expect(find.text('Approve'), findsNothing);
      expect(find.text('Reject'), findsNothing);
    });
  }

  // 2) Admin ต้องเห็นปุ่มเมื่อ Request เป็น Pending
  testWidgets('Admin sees Approve and Reject buttons when request is pending', (tester) async {
    // Arrange
    // 👉 ลองทำ (Case 5): เปลี่ยน RequestStatus.pending เป็น RequestStatus.approved → Fail (Found 0 widgets with text "Approve") → คืนค่า
    await pumpDetail(tester, adminAccount, RequestStatus.pending);

    // Assert
    expect(find.text('Approve'), findsOneWidget);
    expect(find.text('Reject'), findsOneWidget);
  });

  // 3) Admin ต้องไม่เห็นปุ่มเมื่อ Request ถูกดำเนินการแล้ว
  // 👉 ลองทำ (Case 5): ลบ `&& request.status == RequestStatus.pending` ใน canReview (request_rules.dart) → 2 Tests นี้ Fail → ใส่คืน
  for (final status in [RequestStatus.approved, RequestStatus.rejected]) {
    testWidgets('Admin does not see Approve and Reject buttons when status is ${status.label}', (
      tester,
    ) async {
      // Arrange
      await pumpDetail(tester, adminAccount, status);

      // Assert
      expect(find.text('Approve'), findsNothing);
      expect(find.text('Reject'), findsNothing);
    });
  }
}
