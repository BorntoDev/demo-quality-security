import 'package:rms_mobile/features/auth/domain/app_user.dart';
import 'package:rms_mobile/features/requests/domain/request_models.dart';

/// Same limits and messages as the API and the web app.
abstract final class RequestLimits {
  static const titleMaxLength = 150;
  static const descriptionMaxLength = 2000;
  static const rejectionReasonMaxLength = 500;
}

abstract final class ValidationMessages {
  // 👉 ลองทำ (Case 4): แก้เป็น 'Title is needed' → create_request_screen_validation_test.dart Fail → แก้คืน
  static const titleRequired = 'Title is required';
  static const titleTooLong = 'Title must be at most ${RequestLimits.titleMaxLength} characters';
  static const descriptionRequired = 'Description is required';
  static const descriptionTooLong =
      'Description must be at most ${RequestLimits.descriptionMaxLength} characters';
  static const rejectionReasonRequired = 'Rejection reason is required';
  static const rejectionReasonTooLong =
      'Rejection reason must be at most ${RequestLimits.rejectionReasonMaxLength} characters';
}

// Validators follow Flutter's contract: return an error message, or null when valid.
// Whitespace-only input counts as empty.

String? validateTitle(String? value) {
  // 👉 ลองทำ (Case 4): ลบ .trim() → Test whitespace-only Fail → ใส่คืน
  final title = value?.trim() ?? '';
  if (title.isEmpty) return ValidationMessages.titleRequired;
  if (title.length > RequestLimits.titleMaxLength) return ValidationMessages.titleTooLong;
  return null;
}

String? validateDescription(String? value) {
  final description = value?.trim() ?? '';
  if (description.isEmpty) return ValidationMessages.descriptionRequired;
  if (description.length > RequestLimits.descriptionMaxLength) {
    return ValidationMessages.descriptionTooLong;
  }
  return null;
}

String? validateRejectionReason(String? value) {
  final reason = value?.trim() ?? '';
  if (reason.isEmpty) return ValidationMessages.rejectionReasonRequired;
  if (reason.length > RequestLimits.rejectionReasonMaxLength) {
    return ValidationMessages.rejectionReasonTooLong;
  }
  return null;
}

/// Approve / Reject is shown only to admins for pending requests.
/// UX only — the API enforces the same rule.
// 👉 ลองทำ (Case 5): ลบ `&& request.status == RequestStatus.pending` → request_detail_screen_test.dart Fail → ใส่คืน
bool canReview(AppUser user, RequestItem request) =>
    user.isAdmin && request.status == RequestStatus.pending;
