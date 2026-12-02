import 'package:flutter/foundation.dart';

/// Runtime configuration.
///
/// The API URL can be set at build/run time:
///   flutter run --dart-define=API_BASE_URL=http://192.168.1.10:4000/api
class AppConfig {
  const AppConfig({required this.apiBaseUrl});

  factory AppConfig.fromEnvironment() {
    const fromDefine = String.fromEnvironment('API_BASE_URL');
    if (fromDefine.isNotEmpty) {
      return const AppConfig(apiBaseUrl: fromDefine);
    }
    // The Android emulator reaches the host machine through 10.0.2.2
    final isAndroid = !kIsWeb && defaultTargetPlatform == TargetPlatform.android;
    return AppConfig(
      apiBaseUrl: isAndroid ? 'http://10.0.2.2:4000/api' : 'http://localhost:4000/api',
    );
  }

  final String apiBaseUrl;
}
