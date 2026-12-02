import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'package:rms_mobile/core/theme/app_theme.dart';
import 'package:rms_mobile/features/requests/data/requests_repository.dart';
import 'package:rms_mobile/features/requests/domain/request_models.dart';

/// A RequestsRepository for widget tests. Unimplemented methods throw (Fake),
/// so a test fails loudly if the screen calls something unexpected.
class FakeRequestsRepository extends Fake implements RequestsRepository {
  final createCalls = <({String title, String description})>[];

  @override
  Future<RequestItem> create({required String title, required String description}) async {
    createCalls.add((title: title, description: description));
    throw UnimplementedError('Stub the response in your test');
  }
}

/// Wraps a screen with the theme and the providers it needs.
Widget buildTestApp(Widget child, {required RequestsRepository requestsRepository}) {
  return Provider<RequestsRepository>.value(
    value: requestsRepository,
    child: MaterialApp(theme: AppTheme.light(), home: child),
  );
}
