// Baseline test showing how to mock HTTP with MockClient (Module 2).
import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

import 'package:rms_mobile/core/network/api_client.dart';
import 'package:rms_mobile/core/network/api_exception.dart';
import 'package:rms_mobile/core/storage/token_storage.dart';

void main() {
  test('sends the stored token as a Bearer header', () async {
    late http.Request sent;
    final api = ApiClient(
      baseUrl: 'http://api.test/api',
      tokenStorage: InMemoryTokenStorage('abc.def.ghi'),
      httpClient: MockClient((request) async {
        sent = request;
        return http.Response('{"total":0}', 200);
      }),
    );

    await api.get('dashboard/summary');

    expect(sent.url.toString(), 'http://api.test/api/dashboard/summary');
    expect(sent.headers['Authorization'], 'Bearer abc.def.ghi');
  });

  test('turns a 400 response into an ApiException with field errors', () async {
    final api = ApiClient(
      baseUrl: 'http://api.test/api',
      tokenStorage: InMemoryTokenStorage(),
      httpClient: MockClient(
        (_) async => http.Response(
          jsonEncode({
            'statusCode': 400,
            'message': 'Validation failed',
            'errors': {'title': 'Title is required'},
          }),
          400,
        ),
      ),
    );

    await expectLater(
      api.post('requests', body: {'title': ''}),
      throwsA(
        isA<ApiException>()
            .having((e) => e.statusCode, 'statusCode', 400)
            .having((e) => e.fieldErrors['title'], 'title error', 'Title is required'),
      ),
    );
  });
}
