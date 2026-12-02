import 'dart:async';

import 'package:material_ui/material_ui.dart';

import 'package:rms_mobile/app.dart';
import 'package:rms_mobile/core/config/app_config.dart';
import 'package:rms_mobile/core/network/api_client.dart';
import 'package:rms_mobile/core/storage/token_storage.dart';
import 'package:rms_mobile/features/auth/data/auth_repository.dart';
import 'package:rms_mobile/features/auth/presentation/auth_controller.dart';
import 'package:rms_mobile/features/requests/data/requests_repository.dart';

/// Composition root: the only place where real implementations are created.
void main() {
  WidgetsFlutterBinding.ensureInitialized();

  final config = AppConfig.fromEnvironment();
  final tokenStorage = SecureTokenStorage();
  final apiClient = ApiClient(baseUrl: config.apiBaseUrl, tokenStorage: tokenStorage);
  final authController = AuthController(AuthRepository(apiClient, tokenStorage));
  apiClient.onUnauthorized = authController.handleSessionExpired;

  runApp(
    RmsApp(
      config: config,
      authController: authController,
      requestsRepository: RequestsRepository(apiClient),
    ),
  );
  unawaited(authController.restoreSession());
}
