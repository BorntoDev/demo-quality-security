import 'package:rms_mobile/core/network/api_client.dart';
import 'package:rms_mobile/core/network/api_exception.dart';
import 'package:rms_mobile/core/storage/token_storage.dart';
import 'package:rms_mobile/features/auth/domain/app_user.dart';

class AuthRepository {
  AuthRepository(this._api, this._tokenStorage);

  final ApiClient _api;
  final TokenStorage _tokenStorage;

  /// POST /auth/login — stores the JWT in secure storage.
  Future<AppUser> login(String email, String password) async {
    final json = await _api.post(
      'auth/login',
      body: {'email': email.trim(), 'password': password},
      authenticated: false,
    );
    await _tokenStorage.write(json['accessToken'] as String);
    return AppUser.fromJson(json['user'] as Map<String, dynamic>);
  }

  /// Restores the session from a stored token (GET /auth/me), or returns null.
  Future<AppUser?> restoreSession() async {
    if (await _tokenStorage.read() == null) {
      return null;
    }
    try {
      return AppUser.fromJson(await _api.get('auth/me'));
    } on ApiException catch (error) {
      if (error.isUnauthorized) {
        await _tokenStorage.delete();
        return null;
      }
      rethrow;
    }
  }

  /// JWTs are stateless: logging out removes the token from this device.
  Future<void> logout() => _tokenStorage.delete();
}
