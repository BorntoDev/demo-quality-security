import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'package:rms_mobile/core/network/api_exception.dart';
import 'package:rms_mobile/core/theme/app_tokens.dart';
import 'package:rms_mobile/core/widgets/brand.dart';
import 'package:rms_mobile/core/widgets/state_views.dart';
import 'package:rms_mobile/features/auth/domain/login_validators.dart';
import 'package:rms_mobile/features/auth/presentation/auth_controller.dart';

const _demoAccounts = [
  ('User', 'user@example.com'),
  ('User 2', 'user2@example.com'),
  ('Admin', 'admin@example.com'),
];

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _passwordFocus = FocusNode();
  bool _isSubmitting = false;
  String? _error;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    _passwordFocus.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_isSubmitting || !_formKey.currentState!.validate()) {
      return;
    }
    setState(() {
      _isSubmitting = true;
      _error = null;
    });
    try {
      await context.read<AuthController>().login(_emailController.text, _passwordController.text);
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() {
        _error = error.statusCode == 400 ? 'Enter a valid email and password.' : error.message;
        _isSubmitting = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final notice = context.select<AuthController, String?>((auth) => auth.notice);

    return Scaffold(
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            GradientHeader(
              padding: const EdgeInsets.fromLTRB(
                AppSpacing.xl,
                AppSpacing.xl,
                AppSpacing.xl,
                AppSpacing.xxl,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const BrandMark(light: true),
                  const SizedBox(height: AppSpacing.xxl),
                  Text(
                    'Requests in.\nDecisions out.',
                    style: Theme.of(context).textTheme.headlineMedium
                        ?.copyWith(color: Colors.white, fontWeight: FontWeight.w700, height: 1.2),
                  ),
                  const SizedBox(height: AppSpacing.sm),
                  const Text(
                    'Submit, review and track requests on the go.',
                    style: TextStyle(color: AppColors.softPink),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(AppSpacing.xl),
              child: Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text('Welcome back', style: Theme.of(context).textTheme.headlineSmall),
                    const SizedBox(height: AppSpacing.xs),
                    const Text('Log in to continue.', style: TextStyle(color: AppColors.inkMuted)),
                    const SizedBox(height: AppSpacing.xl),
                    if (_error != null) ...[
                      MessageBanner.error(_error!),
                      const SizedBox(height: AppSpacing.lg),
                    ],
                    if (_error == null && notice != null) ...[
                      MessageBanner.info(notice),
                      const SizedBox(height: AppSpacing.lg),
                    ],
                    TextFormField(
                      controller: _emailController,
                      decoration: const InputDecoration(
                        labelText: 'Email',
                        prefixIcon: Icon(Icons.mail_outline),
                      ),
                      keyboardType: TextInputType.emailAddress,
                      autofillHints: const [AutofillHints.username],
                      textInputAction: TextInputAction.next,
                      validator: validateEmail,
                      onFieldSubmitted: (_) => _passwordFocus.requestFocus(),
                    ),
                    const SizedBox(height: AppSpacing.lg),
                    TextFormField(
                      controller: _passwordController,
                      focusNode: _passwordFocus,
                      decoration: const InputDecoration(
                        labelText: 'Password',
                        prefixIcon: Icon(Icons.lock_outline),
                      ),
                      obscureText: true,
                      autofillHints: const [AutofillHints.password],
                      textInputAction: TextInputAction.done,
                      validator: validatePassword,
                      onFieldSubmitted: (_) => _submit(),
                    ),
                    const SizedBox(height: AppSpacing.xl),
                    FilledButton.icon(
                      onPressed: _isSubmitting ? null : _submit,
                      icon: _isSubmitting
                          ? const SizedBox.square(
                              dimension: 18,
                              child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                            )
                          : const Icon(Icons.login),
                      label: Text(_isSubmitting ? 'Logging in…' : 'Log in'),
                    ),
                    const SizedBox(height: AppSpacing.xl),
                    _DemoAccounts(
                      onSelected: (email) {
                        _emailController.text = email;
                        _passwordFocus.requestFocus();
                      },
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _DemoAccounts extends StatelessWidget {
  const _DemoAccounts({required this.onSelected});

  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.lg),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: AppRadius.mdAll,
        border: Border.all(color: AppColors.lineStrong),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'DEMO ACCOUNTS · LOCAL TRAINING ONLY',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              color: AppColors.inkSubtle,
              letterSpacing: 0.6,
            ),
          ),
          const SizedBox(height: AppSpacing.md),
          Wrap(
            spacing: AppSpacing.sm,
            runSpacing: AppSpacing.sm,
            children: [
              for (final (role, email) in _demoAccounts)
                OutlinedButton(
                  onPressed: () => onSelected(email),
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size(0, 36),
                    padding: const EdgeInsets.symmetric(horizontal: AppSpacing.md),
                    shape: const StadiumBorder(),
                    side: const BorderSide(color: AppColors.line),
                    foregroundColor: AppColors.inkMuted,
                    textStyle: const TextStyle(fontSize: 12, fontWeight: FontWeight.w500),
                  ),
                  child: Text('$role: $email'),
                ),
            ],
          ),
          const SizedBox(height: AppSpacing.md),
          const Text(
            'The password is SEED_DEMO_PASSWORD from your .env.',
            style: TextStyle(fontSize: 12, color: AppColors.inkSubtle),
          ),
        ],
      ),
    );
  }
}
