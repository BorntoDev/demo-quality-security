import 'package:material_ui/material_ui.dart';

import 'package:rms_mobile/core/formatters.dart';
import 'package:rms_mobile/core/theme/app_tokens.dart';
import 'package:rms_mobile/features/requests/domain/request_models.dart';
import 'package:rms_mobile/features/requests/presentation/widgets/status_badge.dart';

class RequestTile extends StatelessWidget {
  const RequestTile({
    super.key,
    required this.request,
    required this.onTap,
    this.showRequester = false,
  });

  final RequestItem request;
  final VoidCallback onTap;
  final bool showRequester;

  @override
  Widget build(BuildContext context) {
    final subtitle = [
      request.code,
      formatDate(request.createdAt),
      if (showRequester) request.createdBy.name,
    ].join(' · ');

    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.lg),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      request.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
                    ),
                    const SizedBox(height: AppSpacing.xs),
                    Text(
                      subtitle,
                      style: const TextStyle(color: AppColors.inkSubtle, fontSize: 12),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: AppSpacing.md),
              StatusBadge(status: request.status),
            ],
          ),
        ),
      ),
    );
  }
}
