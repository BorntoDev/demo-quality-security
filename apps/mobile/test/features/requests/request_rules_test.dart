// Baseline unit tests (Module 1 extends these).
import 'package:flutter_test/flutter_test.dart';

import 'package:rms_mobile/features/requests/domain/request_rules.dart';

void main() {
  group('validateTitle', () {
    test('requires a title', () {
      expect(validateTitle(''), 'Title is required');
    });

    test('treats whitespace-only input as empty', () {
      expect(validateTitle('   '), 'Title is required');
    });

    test('accepts a valid title', () {
      expect(validateTitle('New laptop'), isNull);
    });
  });

  test('validateRejectionReason requires a reason', () {
    expect(validateRejectionReason('  '), 'Rejection reason is required');
  });
}
