import 'package:material_ui/material_ui.dart';

import 'package:rms_mobile/core/theme/app_tokens.dart';

/// Loading state with a label for screen readers (and widget tests).
class LoadingView extends StatelessWidget {
  const LoadingView({super.key, this.label = 'Loading…'});

  final String label;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.xxl),
        child: Semantics(
          label: label,
          liveRegion: true,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const CircularProgressIndicator(),
              const SizedBox(height: AppSpacing.lg),
              Text(label, style: const TextStyle(color: AppColors.inkMuted)),
            ],
          ),
        ),
      ),
    );
  }
}

/// Error state with a retry button.
class ErrorView extends StatelessWidget {
  const ErrorView({
    super.key,
    required this.message,
    this.onRetry,
    this.title = 'Something went wrong',
  });

  final String title;
  final String message;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.xl),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const _IconBubble(
              icon: Icons.error_outline,
              color: AppColors.rejectedFg,
              background: AppColors.rejectedBg,
            ),
            const SizedBox(height: AppSpacing.lg),
            Text(
              title,
              style: Theme.of(context).textTheme.titleMedium,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: AppSpacing.xs),
            Text(
              message,
              textAlign: TextAlign.center,
              style: const TextStyle(color: AppColors.inkMuted),
            ),
            if (onRetry != null) ...[
              const SizedBox(height: AppSpacing.lg),
              OutlinedButton.icon(
                onPressed: onRetry,
                icon: const Icon(Icons.refresh),
                label: const Text('Try again'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// Empty state (a successful response with no items).
class EmptyView extends StatelessWidget {
  const EmptyView({super.key, required this.icon, required this.title, this.message, this.action});

  final IconData icon;
  final String title;
  final String? message;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.xl),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            _IconBubble(icon: icon, color: AppColors.burgundy, gradient: AppGradients.gradient1),
            const SizedBox(height: AppSpacing.lg),
            Text(
              title,
              style: Theme.of(context).textTheme.titleMedium,
              textAlign: TextAlign.center,
            ),
            if (message != null) ...[
              const SizedBox(height: AppSpacing.xs),
              Text(
                message!,
                textAlign: TextAlign.center,
                style: const TextStyle(color: AppColors.inkMuted),
              ),
            ],
            if (action != null) ...[const SizedBox(height: AppSpacing.lg), action!],
          ],
        ),
      ),
    );
  }
}

/// Inline message banner (error / success / info).
class MessageBanner extends StatelessWidget {
  const MessageBanner.error(this.message, {super.key})
    : _background = AppColors.rejectedBg,
      _foreground = AppColors.rejectedFg,
      _border = AppColors.rejectedBorder,
      _icon = Icons.error_outline;

  const MessageBanner.success(this.message, {super.key})
    : _background = AppColors.approvedBg,
      _foreground = AppColors.approvedFg,
      _border = AppColors.approvedBorder,
      _icon = Icons.check_circle_outline;

  const MessageBanner.info(this.message, {super.key})
    : _background = AppColors.primarySoft,
      _foreground = AppColors.burgundy,
      _border = AppColors.line,
      _icon = Icons.info_outline;

  final String message;
  final Color _background;
  final Color _foreground;
  final Color _border;
  final IconData _icon;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(AppSpacing.md),
        decoration: BoxDecoration(
          color: _background,
          border: Border.all(color: _border),
          borderRadius: AppRadius.mdAll,
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(_icon, color: _foreground, size: 20),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: Text(
                message,
                style: TextStyle(color: _foreground, fontWeight: FontWeight.w500),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _IconBubble extends StatelessWidget {
  const _IconBubble({required this.icon, required this.color, this.background, this.gradient});

  final IconData icon;
  final Color color;
  final Color? background;
  final Gradient? gradient;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 56,
      height: 56,
      decoration: BoxDecoration(color: background, gradient: gradient, shape: BoxShape.circle),
      child: Icon(icon, color: color, size: 26),
    );
  }
}
