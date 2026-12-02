import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'package:rms_mobile/core/config/app_config.dart';
import 'package:rms_mobile/core/theme/app_theme.dart';
import 'package:rms_mobile/core/widgets/brand.dart';
import 'package:rms_mobile/features/auth/presentation/auth_controller.dart';
import 'package:rms_mobile/features/auth/presentation/login_screen.dart';
import 'package:rms_mobile/features/home/home_shell.dart';
import 'package:rms_mobile/features/requests/data/requests_repository.dart';

/// Root widget. Dependencies are passed in (see main.dart), so tests can
/// build the app with fakes instead of the real API.
class RmsApp extends StatefulWidget {
  const RmsApp({
    super.key,
    required this.config,
    required this.authController,
    required this.requestsRepository,
  });

  final AppConfig config;
  final AuthController authController;
  final RequestsRepository requestsRepository;

  @override
  State<RmsApp> createState() => _RmsAppState();
}

class _RmsAppState extends State<RmsApp> {
  final _navigatorKey = GlobalKey<NavigatorState>();

  @override
  void initState() {
    super.initState();
    widget.authController.addListener(_onAuthChanged);
  }

  @override
  void dispose() {
    widget.authController.removeListener(_onAuthChanged);
    super.dispose();
  }

  /// After logout / session expiry, close every pushed screen (e.g. a request detail).
  void _onAuthChanged() {
    if (widget.authController.status == AuthStatus.unauthenticated) {
      _navigatorKey.currentState?.popUntil((route) => route.isFirst);
    }
  }

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        Provider<AppConfig>.value(value: widget.config),
        ChangeNotifierProvider<AuthController>.value(value: widget.authController),
        Provider<RequestsRepository>.value(value: widget.requestsRepository),
      ],
      child: MaterialApp(
        title: 'RMS · Request Management',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.light(),
        navigatorKey: _navigatorKey,
        home: const AuthGate(),
      ),
    );
  }
}

/// Shows login, the home screen, or a splash while the session is restored.
class AuthGate extends StatelessWidget {
  const AuthGate({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthController>();
    return switch (auth.status) {
      AuthStatus.unknown => const Scaffold(body: Center(child: BrandMark())),
      AuthStatus.unauthenticated => const LoginScreen(),
      AuthStatus.authenticated => HomeShell(key: ValueKey(auth.user!.id), user: auth.user!),
    };
  }
}
