import 'package:material_ui/material_ui.dart';

import 'package:rms_mobile/features/requests/domain/request_models.dart';
import 'package:rms_mobile/features/requests/presentation/request_list_screen.dart';

/// Admin review queue: pending requests, oldest first.
/// Tapping one opens the detail screen with Approve / Reject.
class AdminApprovalScreen extends StatelessWidget {
  const AdminApprovalScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const RequestListScreen(
      title: 'Approvals',
      subtitle: 'Pending requests, oldest first',
      fixedStatus: RequestStatus.pending,
      oldestFirst: true,
      showRequester: true,
      emptyTitle: 'All caught up',
      emptyMessage: 'There are no pending requests right now.',
    );
  }
}
