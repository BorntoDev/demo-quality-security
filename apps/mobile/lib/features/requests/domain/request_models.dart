/// Domain models for requests — plain Dart, no Flutter imports
/// (UI styling for a status lives in presentation/widgets/status_badge.dart).
enum RequestStatus {
  pending('PENDING', 'Pending'),
  approved('APPROVED', 'Approved'),
  rejected('REJECTED', 'Rejected');

  const RequestStatus(this.apiValue, this.label);

  final String apiValue;
  final String label;

  static RequestStatus fromJson(String value) =>
      values.firstWhere((status) => status.apiValue == value, orElse: () => pending);
}

class UserSummary {
  const UserSummary({required this.id, required this.name, required this.email});

  factory UserSummary.fromJson(Map<String, dynamic> json) => UserSummary(
    id: json['id'] as int,
    name: json['name'] as String,
    email: json['email'] as String,
  );

  final int id;
  final String name;
  final String email;
}

/// A request as returned by the API (see Swagger: /api/docs).
class RequestItem {
  const RequestItem({
    required this.id,
    required this.code,
    required this.title,
    required this.description,
    required this.status,
    required this.createdBy,
    required this.reviewedBy,
    required this.rejectionReason,
    required this.createdAt,
    required this.updatedAt,
    required this.reviewedAt,
  });

  factory RequestItem.fromJson(Map<String, dynamic> json) => RequestItem(
    id: json['id'] as int,
    code: json['code'] as String,
    title: json['title'] as String,
    description: json['description'] as String,
    status: RequestStatus.fromJson(json['status'] as String),
    createdBy: UserSummary.fromJson(json['createdBy'] as Map<String, dynamic>),
    reviewedBy: json['reviewedBy'] == null
        ? null
        : UserSummary.fromJson(json['reviewedBy'] as Map<String, dynamic>),
    rejectionReason: json['rejectionReason'] as String?,
    createdAt: DateTime.parse(json['createdAt'] as String),
    updatedAt: DateTime.parse(json['updatedAt'] as String),
    reviewedAt: json['reviewedAt'] == null ? null : DateTime.parse(json['reviewedAt'] as String),
  );

  final int id;
  final String code;
  final String title;
  final String description;
  final RequestStatus status;
  final UserSummary createdBy;
  final UserSummary? reviewedBy;
  final String? rejectionReason;
  final DateTime createdAt;
  final DateTime updatedAt;
  final DateTime? reviewedAt;
}

class PageResult<T> {
  const PageResult({
    required this.items,
    required this.page,
    required this.pageSize,
    required this.total,
    required this.totalPages,
  });

  final List<T> items;
  final int page;
  final int pageSize;
  final int total;
  final int totalPages;

  bool get hasMore => page < totalPages;
}

class DashboardSummary {
  const DashboardSummary({
    required this.total,
    required this.pending,
    required this.approved,
    required this.rejected,
  });

  factory DashboardSummary.fromJson(Map<String, dynamic> json) => DashboardSummary(
    total: json['total'] as int,
    pending: json['pending'] as int,
    approved: json['approved'] as int,
    rejected: json['rejected'] as int,
  );

  final int total;
  final int pending;
  final int approved;
  final int rejected;
}
