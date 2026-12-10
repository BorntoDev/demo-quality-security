// CASE 4 — Flutter: MockClient & Fake (training/module-02/4_case_flutter_mockclient_fake.md)
// Copy to: apps/mobile/test/core/api_client_mock_test.dart
//
// ApiClient takes an http.Client in its constructor (Dependency Injection), so the test passes
// MockClient from package:http/testing.dart — no server, no network.
//   MockClient(handler)    → Stub when it only returns a response,
//                            Mock when the test also checks the captured request
//   InMemoryTokenStorage   → Fake (a real, working storage that just lives in memory)
//   debugDefaultTargetPlatformOverride → controls the "environment" AppConfig reads
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

import 'package:rms_mobile/core/config/app_config.dart';
import 'package:rms_mobile/core/network/api_client.dart';
import 'package:rms_mobile/core/network/api_exception.dart';
import 'package:rms_mobile/core/storage/token_storage.dart';
import 'package:rms_mobile/features/requests/data/requests_repository.dart';

const _baseUrl = 'http://api.test/api';

ApiClient _apiWith(MockClient client, {TokenStorage? tokens}) => ApiClient(
  baseUrl: _baseUrl,
  tokenStorage: tokens ?? InMemoryTokenStorage('abc.def.ghi'),
  httpClient: client,
);

void main() {
  group('ApiClient error mapping (Stub responses)', () {
    test('turns a network failure into ApiException with status 0', () async {
      final api = _apiWith(MockClient((_) async => throw http.ClientException('Connection refused')));

      await expectLater(
        api.get('dashboard/summary'),
        throwsA(
          isA<ApiException>()
              .having((e) => e.statusCode, 'statusCode', 0)
              .having((e) => e.message, 'message', ApiException.networkMessage),
        ),
      );
    });

    test('hides server details on 500', () async {
      final api = _apiWith(
        MockClient((_) async => http.Response('{"message":"PrismaClientKnownRequestError"}', 500)),
      );

      await expectLater(
        api.get('requests/7'),
        throwsA(isA<ApiException>().having((e) => e.message, 'message', ApiException.serverMessage)),
      );
    });

    test('calls onUnauthorized on 401', () async {
      final api = _apiWith(MockClient((_) async => http.Response('{"message":"Unauthorized"}', 401)));
      var unauthorizedCalls = 0;
      api.onUnauthorized = () => unauthorizedCalls++;

      await expectLater(api.get('requests'), throwsA(isA<ApiException>()));
      expect(unauthorizedCalls, 1);
    });
  });

  group('RequestsRepository over a mocked HTTP client (Mock — check the request)', () {
    test('POSTs trimmed values with the Bearer token', () async {
      late http.Request sent;
      final repository = RequestsRepository(
        _apiWith(
          MockClient((request) async {
            sent = request;
            return http.Response(jsonEncode(_requestJson), 201);
          }),
        ),
      );

      final created = await repository.create(title: '  New laptop  ', description: ' Old one is slow ');

      expect(sent.method, 'POST');
      expect(sent.url.toString(), '$_baseUrl/requests');
      expect(sent.headers['Authorization'], 'Bearer abc.def.ghi');
      expect(jsonDecode(sent.body), {'title': 'New laptop', 'description': 'Old one is slow'});
      expect(created.code, 'REQ-0007');
    });

    test('does not send a token after logout (Fake token storage)', () async {
      final tokens = InMemoryTokenStorage('abc.def.ghi');
      late http.Request sent;
      final api = _apiWith(
        MockClient((request) async {
          sent = request;
          return http.Response('{"total":0}', 200);
        }),
        tokens: tokens,
      );

      await tokens.delete();
      await api.get('dashboard/summary');

      expect(sent.headers.containsKey('Authorization'), isFalse);
    });
  });

  group('AppConfig — the "environment" is injected through a debug override', () {
    tearDown(() => debugDefaultTargetPlatformOverride = null);

    test('Android emulator reaches the host through 10.0.2.2', () {
      debugDefaultTargetPlatformOverride = TargetPlatform.android;
      expect(AppConfig.fromEnvironment().apiBaseUrl, 'http://10.0.2.2:4000/api');
    });

    test('other platforms use localhost', () {
      debugDefaultTargetPlatformOverride = TargetPlatform.iOS;
      expect(AppConfig.fromEnvironment().apiBaseUrl, 'http://localhost:4000/api');
    });
  });
}

const _requestJson = {
  'id': 7,
  'code': 'REQ-0007',
  'title': 'New laptop',
  'description': 'Old one is slow',
  'status': 'PENDING',
  'createdBy': {'id': 2, 'name': 'User', 'email': 'user@example.com'},
  'reviewedBy': null,
  'rejectionReason': null,
  'createdAt': '2026-12-01T09:00:00.000Z',
  'updatedAt': '2026-12-01T09:00:00.000Z',
  'reviewedAt': null,
};
