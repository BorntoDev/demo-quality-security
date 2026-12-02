import 'package:flutter/foundation.dart';

import 'package:rms_mobile/core/network/api_exception.dart';
import 'package:rms_mobile/features/auth/data/auth_repository.dart';
import 'package:rms_mobile/features/auth/domain/app_user.dart';

enum AuthStatus { unknown, authenticated, unauthenticated }

/// App-wide authentication state. Screens listen to it through Provider.
class AuthController extends ChangeNotifier {
  AuthController(this._repository);

  final AuthRepository _repository;

  AuthStatus _status = AuthStatus.unknown;
  AppUser? _user;
  String? _notice;

  AuthStatus get status => _status;
  AppUser? get user => _user;

  /// A one-time message for the login screen (e.g. "session expired").
  String? get notice => _notice;

  Future<void> restoreSession() async {
    try {
      _user = await _repository.restoreSession();
    } on ApiException {
      _user = null;
      _notice = 'Could not reach the server. Log in when it is available.';
    }
    _status = _user == null ? AuthStatus.unauthenticated : AuthStatus.authenticated;
    notifyListeners();
  }

  /// Throws [ApiException] on failure so the login screen can show the message.
  Future<void> login(String email, String password) async {
    _user = await _repository.login(email, password);
    _status = AuthStatus.authenticated;
    _notice = null;
    notifyListeners();
  }

  Future<void> logout({String? notice}) async {
    await _repository.logout();
    _user = null;
    _status = AuthStatus.unauthenticated;
    _notice = notice;
    notifyListeners();
  }

  /// Called by ApiClient when the API answers 401.
  void handleSessionExpired() {
    if (_status == AuthStatus.authenticated) {
      logout(notice: 'Your session has expired. Please log in again.');
    }
  }
}
