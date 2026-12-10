// Module 1 — Case 6 (reference solution): request_rules.dart (validators + canReview).
// Copy to apps/mobile/test/features/requests/ and run:
//   flutter test test/features/requests/request_rules_workshop_test.dart
import 'package:flutter_test/flutter_test.dart';

import 'package:rms_mobile/features/auth/domain/app_user.dart';
import 'package:rms_mobile/features/requests/domain/request_models.dart';
import 'package:rms_mobile/features/requests/domain/request_rules.dart';

// Sample test data (example.com is reserved for documentation).
const _admin = AppUser(
  id: 1,
  email: 'admin@example.com',
  name: 'Sample Admin',
  role: UserRole.admin,
);
const _user = AppUser(id: 2, email: 'user@example.com', name: 'Sample User', role: UserRole.user);

RequestItem _requestWithStatus(RequestStatus status) => RequestItem(
  id: 7,
  code: 'REQ-0007',
  title: 'New laptop',
  description: 'Needed for onboarding',
  status: status,
  createdBy: const UserSummary(id: 2, name: 'Sample User', email: 'user@example.com'),
  reviewedBy: null,
  rejectionReason: null,
  createdAt: DateTime.utc(2026, 12, 1, 9),
  updatedAt: DateTime.utc(2026, 12, 1, 9),
  reviewedAt: null,
);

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
      test('accepts a title of exactly 150 characters', () {
        expect(validateTitle('a' * RequestLimits.titleMaxLength), isNull);
      });

      test('measures the title after trimming (150 chars + spaces is valid)', () {
        expect(validateTitle('  ${'a' * RequestLimits.titleMaxLength}  '), isNull);
      });

      test('treats null (field never filled) as empty', () {
        expect(validateTitle(null), 'Title is required');
      });
    });

    group('error case', () {
      test('rejects 151 characters with the "too long" message', () {
        expect(
          validateTitle('a' * (RequestLimits.titleMaxLength + 1)),
          'Title must be at most 150 characters',
        );
      });

      test('treats tabs and new lines as empty', () {
        expect(validateTitle('\t\n '), 'Title is required');
      });
    });
  });

  group('validateDescription', () {
    test('accepts exactly 2000 characters', () {
      expect(validateDescription('d' * RequestLimits.descriptionMaxLength), isNull);
    });

    test('rejects 2001 characters with the "too long" message', () {
      expect(
        validateDescription('d' * (RequestLimits.descriptionMaxLength + 1)),
        'Description must be at most 2000 characters',
      );
    });

    test('requires a description', () {
      expect(validateDescription('   '), 'Description is required');
    });
  });

  group('validateRejectionReason', () {
    test('accepts exactly 500 characters', () {
      expect(validateRejectionReason('r' * RequestLimits.rejectionReasonMaxLength), isNull);
    });

    test('rejects 501 characters with the "too long" message', () {
      expect(
        validateRejectionReason('r' * (RequestLimits.rejectionReasonMaxLength + 1)),
        'Rejection reason must be at most 500 characters',
      );
    });

    test('treats null as missing', () {
      expect(validateRejectionReason(null), 'Rejection reason is required');
    });

    test('treats whitespace-only as missing', () {
      expect(validateRejectionReason(' \t\n '), 'Rejection reason is required');
    });
  });

  group('canReview', () {
    test('allows an admin to review a pending request', () {
      expect(canReview(_admin, _requestWithStatus(RequestStatus.pending)), isTrue);
    });

    for (final status in [RequestStatus.approved, RequestStatus.rejected]) {
      test('hides review for an admin when the request is already ${status.apiValue}', () {
        expect(canReview(_admin, _requestWithStatus(status)), isFalse);
      });
    }

    test('hides review for a regular user, even on a pending request', () {
      expect(canReview(_user, _requestWithStatus(RequestStatus.pending)), isFalse);
    });
  });
}
