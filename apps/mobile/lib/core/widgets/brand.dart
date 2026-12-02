import 'package:material_ui/material_ui.dart';

import 'package:rms_mobile/core/theme/app_tokens.dart';

/// Logo mark (gradient 3 tile) + product name, as in the web sidebar.
class BrandMark extends StatelessWidget {
  const BrandMark({super.key, this.light = false});

  final bool light;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 40,
          height: 40,
          decoration: const BoxDecoration(
            gradient: AppGradients.gradient3,
            borderRadius: AppRadius.mdAll,
          ),
          child: const Icon(Icons.assignment_turned_in_outlined, color: Colors.white, size: 22),
        ),
        const SizedBox(width: AppSpacing.md),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'RMS',
              style: TextStyle(
                fontWeight: FontWeight.w700,
                fontSize: 16,
                color: light ? Colors.white : AppColors.deepBurgundy,
              ),
            ),
            Text(
              'Request Management',
              style: TextStyle(
                fontSize: 12,
                color: light ? AppColors.softPink : AppColors.inkSubtle,
              ),
            ),
          ],
        ),
      ],
    );
  }
}

/// Dark header surface using Gradient 4 (the brand's hero gradient).
class GradientHeader extends StatelessWidget {
  const GradientHeader({super.key, required this.child, this.padding});

  final Widget child;
  final EdgeInsetsGeometry? padding;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        gradient: AppGradients.gradient4,
        borderRadius: BorderRadius.vertical(bottom: Radius.circular(AppRadius.xl)),
      ),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding:
              padding ??
              const EdgeInsets.fromLTRB(AppSpacing.xl, AppSpacing.lg, AppSpacing.xl, AppSpacing.xl),
          child: child,
        ),
      ),
    );
  }
}

/// Section title used on dashboards and detail screens.
class SectionTitle extends StatelessWidget {
  const SectionTitle(this.title, {super.key, this.trailing});

  final String title;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: AppSpacing.md),
      child: Row(
        children: [
          Expanded(child: Text(title, style: Theme.of(context).textTheme.titleMedium)),
          ?trailing,
        ],
      ),
    );
  }
}
