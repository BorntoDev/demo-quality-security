import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'package:rms_mobile/core/theme/app_theme.dart';
import 'package:rms_mobile/features/auth/data/auth_repository.dart';
import 'package:rms_mobile/features/auth/domain/app_user.dart';
import 'package:rms_mobile/features/auth/presentation/auth_controller.dart';
import 'package:rms_mobile/features/requests/data/requests_repository.dart';
import 'package:rms_mobile/features/requests/domain/request_models.dart';

const userAccount = AppUser(
  id: 2,
  email: 'user@example.com',
  name: 'Uma Patel',
  role: UserRole.user,
);
const adminAccount = AppUser(
  id: 1,
  email: 'admin@example.com',
  name: 'Alex Morgan',
  role: UserRole.admin,
);

RequestItem buildRequest({RequestStatus status = RequestStatus.pending}) => RequestItem(
  id: 7,
  code: 'REQ-0007',
  title: 'New laptop for development',
  description: 'Needed for work',
  status: status,
  createdBy: const UserSummary(id: 2, name: 'Uma Patel', email: 'user@example.com'),
  reviewedBy: null,
  rejectionReason: null,
  createdAt: DateTime(2026, 12, 1, 9),
  updatedAt: DateTime(2026, 12, 1, 9),
  reviewedAt: null,
);

/// RequestsRepository ที่ Test กำหนดผลลัพธ์เองได้ — Method ที่ไม่ได้ใช้จะ Throw (Fake)
class StubRequestsRepository extends Fake implements RequestsRepository {
  StubRequestsRepository({this.onGetById, this.onCreate});

  final Future<RequestItem> Function(int id)? onGetById;
  final Future<RequestItem> Function()? onCreate;
  final createCalls = <({String title, String description})>[];

  @override
  Future<RequestItem> getById(int id) => onGetById!(id);

  @override
  Future<RequestItem> create({required String title, required String description}) {
    createCalls.add((title: title, description: description));
    return onCreate!();
  }
}

class _FakeAuthRepository extends Fake implements AuthRepository {
  _FakeAuthRepository(this.user);

  final AppUser user;

  @override
  Future<AppUser> login(String email, String password) async => user;
}

/// AuthController ที่ Login เป็น user ที่กำหนดไว้แล้ว
Future<AuthController> signedInAs(AppUser user) async {
  final auth = AuthController(_FakeAuthRepository(user));
  await auth.login(user.email, 'not-used');
  return auth;
}

/// ห่อ Screen ด้วย Theme, AuthController และ RequestsRepository
Widget buildAppWithAuth(
  Widget child, {
  required AuthController auth,
  required RequestsRepository requestsRepository,
}) {
  return MultiProvider(
    providers: [
      ChangeNotifierProvider<AuthController>.value(value: auth),
      Provider<RequestsRepository>.value(value: requestsRepository),
    ],
    child: MaterialApp(theme: AppTheme.light(), home: child),
  );
}
