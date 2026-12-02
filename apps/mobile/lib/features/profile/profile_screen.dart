import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'package:rms_mobile/core/config/app_config.dart';
import 'package:rms_mobile/core/theme/app_tokens.dart';
import 'package:rms_mobile/features/auth/domain/app_user.dart';
import 'package:rms_mobile/features/auth/presentation/auth_controller.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key, required this.user});

  final AppUser user;

  Future<void> _confirmLogout(BuildContext context) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Log out?'),
        content: const Text('You will need to log in again to use the app.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            style: TextButton.styleFrom(foregroundColor: AppColors.inkMuted),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            style: FilledButton.styleFrom(minimumSize: const Size(64, 44)),
            child: const Text('Log out'),
          ),
        ],
      ),
    );
    if (confirmed == true && context.mounted) {
      await context.read<AuthController>().logout();
    }
  }

  @override
  Widget build(BuildContext context) {
    final config = context.read<AppConfig>();
    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: ListView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(AppSpacing.xl),
              child: Column(
                children: [
                  Container(
                    width: 72,
                    height: 72,
                    alignment: Alignment.center,
                    decoration: const BoxDecoration(
                      gradient: AppGradients.gradient1,
                      shape: BoxShape.circle,
                    ),
                    child: Text(
                      user.initials,
                      style: const TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.w700,
                        color: AppColors.burgundy,
                      ),
                    ),
                  ),
                  const SizedBox(height: AppSpacing.md),
                  Text(user.name, style: Theme.of(context).textTheme.titleLarge),
                  const SizedBox(height: AppSpacing.xs),
                  Text(user.email, style: const TextStyle(color: AppColors.inkMuted)),
                  const SizedBox(height: AppSpacing.md),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                    decoration: BoxDecoration(
                      color: user.isAdmin ? AppColors.burgundy : AppColors.softPink,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      user.role.label,
                      style: TextStyle(
                        fontWeight: FontWeight.w600,
                        color: user.isAdmin ? Colors.white : AppColors.burgundy,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: AppSpacing.md),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.dns_outlined, color: AppColors.burgundy),
                  title: const Text('API server'),
                  subtitle: Text(config.apiBaseUrl),
                ),
                const Divider(),
                const ListTile(
                  leading: Icon(Icons.school_outlined, color: AppColors.burgundy),
                  title: Text('Environment'),
                  subtitle: Text('Local training environment'),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.xl),
          OutlinedButton.icon(
            onPressed: () => _confirmLogout(context),
            style: OutlinedButton.styleFrom(
              foregroundColor: AppColors.rejectedFg,
              side: const BorderSide(color: AppColors.rejectedBorder),
            ),
            icon: const Icon(Icons.logout),
            label: const Text('Log out'),
          ),
        ],
      ),
    );
  }
}
