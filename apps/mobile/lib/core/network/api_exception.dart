/// An error returned by the API (or a network failure, with [statusCode] 0).
class ApiException implements Exception {
  const ApiException(this.message, {this.statusCode = 0, this.fieldErrors = const {}});

  static const networkMessage = 'Unable to reach the server. Check your connection and try again.';
  static const serverMessage = 'Something went wrong on our side. Please try again.';

  final String message;
  final int statusCode;

  /// Field-level validation messages, e.g. {'title': 'Title is required'}.
  final Map<String, String> fieldErrors;

  bool get isUnauthorized => statusCode == 401;
  bool get isNotFound => statusCode == 404;

  @override
  String toString() => 'ApiException($statusCode): $message';
}
