// Module 1 — Case 6 (starter): request_rules.dart (validators + canReview).
// Copy to apps/mobile/test/features/requests/ and run:
//   flutter test test/features/requests/request_rules_workshop_test.dart
// Replace every `skip` test with a real one. Reference: training/module-01/solutions/
import 'package:flutter_test/flutter_test.dart';

import 'package:rms_mobile/features/requests/domain/request_rules.dart';

void main() {
  group('validateTitle', () {
    group('happy path', () {
      test('returns null for a normal title', () {
        // Arrange
        const title = 'New laptop';

        // Act
        final error = validateTitle(title);

        // Assert
        expect(error, isNull);
      });
    });

    group('edge case', () {
      test('accepts a title of exactly 150 characters', () {}, skip: 'TODO');
      test('measures the title after trimming (150 chars + spaces is valid)', () {}, skip: 'TODO');
      test('treats null (field never filled) as empty', () {}, skip: 'TODO');
    });

    group('error case', () {
      test('rejects 151 characters with the "too long" message', () {}, skip: 'TODO');
      test('treats tabs and new lines as empty', () {}, skip: 'TODO');
    });
  });

  group('validateRejectionReason', () {
    test('accepts exactly 500 / rejects 501 characters', () {}, skip: 'TODO');
    test('treats null and whitespace-only as missing', () {}, skip: 'TODO');
  });

  group('canReview', () {
    // Needs AppUser (features/auth/domain/app_user.dart) and RequestItem
    // (features/requests/domain/request_models.dart) — see the solution for a small builder.
    test('allows an admin to review a pending request', () {}, skip: 'TODO');
    test('hides review for an admin when the request is APPROVED / REJECTED', () {}, skip: 'TODO');
    test('hides review for a regular user', () {}, skip: 'TODO');
  });
}
