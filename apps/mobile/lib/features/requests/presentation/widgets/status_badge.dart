import 'package:material_ui/material_ui.dart';

import 'package:rms_mobile/core/theme/app_tokens.dart';
import 'package:rms_mobile/features/requests/domain/request_models.dart';

/// Visual style of each status (same as the web StatusBadge).
extension RequestStatusStyle on RequestStatus {
  IconData get icon => switch (this) {
    RequestStatus.pending => Icons.schedule,
    RequestStatus.approved => Icons.check_circle_outline,
    RequestStatus.rejected => Icons.cancel_outlined,
  };

  Color get background => switch (this) {
    RequestStatus.pending => AppColors.pendingBg,
    RequestStatus.approved => AppColors.approvedBg,
    RequestStatus.rejected => AppColors.rejectedBg,
  };

  Color get foreground => switch (this) {
    RequestStatus.pending => AppColors.pendingFg,
    RequestStatus.approved => AppColors.approvedFg,
    RequestStatus.rejected => AppColors.rejectedFg,
  };

  Color get border => switch (this) {
    RequestStatus.pending => AppColors.pendingBorder,
    RequestStatus.approved => AppColors.approvedBorder,
    RequestStatus.rejected => AppColors.rejectedBorder,
  };

  Color get iconColor => switch (this) {
    RequestStatus.pending => AppColors.pendingIcon,
    RequestStatus.approved => AppColors.approvedIcon,
    RequestStatus.rejected => AppColors.rejectedIcon,
  };
}

/// Status = icon + text + colour (never colour alone).
class StatusBadge extends StatelessWidget {
  const StatusBadge({super.key, required this.status, this.large = false});

  final RequestStatus status;
  final bool large;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: 'Status: ${status.label}',
      excludeSemantics: true,
      child: Container(
        padding: EdgeInsets.symmetric(horizontal: large ? 12 : 10, vertical: large ? 6 : 4),
        decoration: BoxDecoration(
          color: status.background,
          border: Border.all(color: status.border),
          borderRadius: BorderRadius.circular(999),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(status.icon, size: large ? 16 : 14, color: status.foreground),
            const SizedBox(width: 6),
            Text(
              status.label,
              style: TextStyle(
                color: status.foreground,
                fontSize: large ? 13 : 12,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
