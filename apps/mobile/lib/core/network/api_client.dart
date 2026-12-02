import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import 'package:rms_mobile/core/network/api_exception.dart';
import 'package:rms_mobile/core/storage/token_storage.dart';

typedef JsonMap = Map<String, dynamic>;

/// Thin JSON client for the NestJS API (same API as the web app).
///
/// - Adds `Authorization: Bearer <token>` from [TokenStorage]
/// - Converts error responses into [ApiException] (with field errors)
/// - The [http.Client] is injected, so tests can pass `MockClient` from
///   `package:http/testing.dart` instead of calling a real server.
class ApiClient {
  ApiClient({
    required String baseUrl,
    required this.tokenStorage,
    http.Client? httpClient,
    this.timeout = const Duration(seconds: 15),
  }) : _baseUrl = baseUrl.endsWith('/') ? baseUrl.substring(0, baseUrl.length - 1) : baseUrl,
       _http = httpClient ?? http.Client();

  final String _baseUrl;
  final TokenStorage tokenStorage;
  final http.Client _http;
  final Duration timeout;

  /// Called when an authenticated call returns 401 (expired or invalid token).
  void Function()? onUnauthorized;

  String get baseUrl => _baseUrl;

  Future<JsonMap> get(String path, {Map<String, String?> query = const {}}) {
    return _send('GET', path, query: query);
  }

  Future<JsonMap> post(String path, {Object? body, bool authenticated = true}) {
    return _send('POST', path, body: body, authenticated: authenticated);
  }

  Future<JsonMap> _send(
    String method,
    String path, {
    Map<String, String?> query = const {},
    Object? body,
    bool authenticated = true,
  }) async {
    final params = {
      for (final entry in query.entries)
        if (entry.value != null && entry.value!.isNotEmpty) entry.key: entry.value!,
    };
    final uri = Uri.parse('$_baseUrl/$path')
        .replace(queryParameters: params.isEmpty ? null : params);
    final headers = <String, String>{'Accept': 'application/json'};
    if (body != null) {
      headers['Content-Type'] = 'application/json';
    }
    if (authenticated) {
      final token = await tokenStorage.read();
      if (token != null) {
        headers['Authorization'] = 'Bearer $token';
      }
    }

    final http.Response response;
    try {
      final future = method == 'GET'
          ? _http.get(uri, headers: headers)
          : _http.post(uri, headers: headers, body: body == null ? null : jsonEncode(body));
      response = await future.timeout(timeout);
    } on TimeoutException {
      throw const ApiException(ApiException.networkMessage);
    } on http.ClientException {
      throw const ApiException(ApiException.networkMessage);
    }

    final json = _decode(response.body);
    if (response.statusCode >= 200 && response.statusCode < 300) {
      return json;
    }
    if (response.statusCode == 401 && authenticated) {
      onUnauthorized?.call();
    }
    throw _toException(response.statusCode, json);
  }

  JsonMap _decode(String body) {
    if (body.isEmpty) {
      return {};
    }
    try {
      final decoded = jsonDecode(body);
      return decoded is JsonMap ? decoded : {'data': decoded};
    } on FormatException {
      return {};
    }
  }

  ApiException _toException(int statusCode, JsonMap json) {
    if (statusCode >= 500) {
      return ApiException(ApiException.serverMessage, statusCode: statusCode);
    }
    final errors = json['errors'];
    return ApiException(
      json['message'] as String? ?? 'Request failed ($statusCode)',
      statusCode: statusCode,
      fieldErrors: errors is Map
          ? {for (final e in errors.entries) e.key.toString(): e.value.toString()}
          : const {},
    );
  }
}
