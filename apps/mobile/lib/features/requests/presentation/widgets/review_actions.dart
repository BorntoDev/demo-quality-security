import 'package:material_ui/material_ui.dart';

import 'package:rms_mobile/core/theme/app_tokens.dart';
import 'package:rms_mobile/features/requests/domain/request_rules.dart';

enum ReviewInProgress { none, approve, reject }

/// Approve / Reject buttons. The parent renders this only when canReview() is true.
class ReviewActions extends StatelessWidget {
  const ReviewActions({
    super.key,
    required this.onApprove,
    required this.onReject,
    this.inProgress = ReviewInProgress.none,
  });

  final VoidCallback onApprove;
  final VoidCallback onReject;
  final ReviewInProgress inProgress;

  @override
  Widget build(BuildContext context) {
    final busy = inProgress != ReviewInProgress.none;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(height: 6, decoration: const BoxDecoration(gradient: AppGradients.gradient3)),
          Padding(
            padding: const EdgeInsets.all(AppSpacing.lg),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Review this request', style: Theme.of(context).textTheme.titleMedium),
                const SizedBox(height: AppSpacing.xs),
                const Text(
                  'This decision is final and cannot be changed.',
                  style: TextStyle(color: AppColors.inkMuted),
                ),
                const SizedBox(height: AppSpacing.lg),
                Row(
                  children: [
                    Expanded(
                      child: FilledButton.icon(
                        style: FilledButton.styleFrom(backgroundColor: AppColors.approve),
                        onPressed: busy ? null : onApprove,
                        icon: inProgress == ReviewInProgress.approve
                            ? const _ButtonSpinner()
                            : const Icon(Icons.check_circle_outline),
                        label: const Text('Approve'),
                      ),
                    ),
                    const SizedBox(width: AppSpacing.md),
                    Expanded(
                      child: OutlinedButton.icon(
                        style: OutlinedButton.styleFrom(
                          foregroundColor: AppColors.rejectedFg,
                          side: const BorderSide(color: AppColors.rejectedBorder),
                        ),
                        onPressed: busy ? null : onReject,
                        icon: inProgress == ReviewInProgress.reject
                            ? const _ButtonSpinner(color: AppColors.rejectedFg)
                            : const Icon(Icons.cancel_outlined),
                        label: const Text('Reject'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ButtonSpinner extends StatelessWidget {
  const _ButtonSpinner({this.color = Colors.white});

  final Color color;

  @override
  Widget build(BuildContext context) {
    return SizedBox.square(
      dimension: 18,
      child: CircularProgressIndicator(strokeWidth: 2, color: color),
    );
  }
}

/// Asks for the rejection reason. Returns the reason, or null when cancelled.
Future<String?> showRejectReasonDialog(BuildContext context) {
  return showDialog<String>(context: context, builder: (_) => const _RejectReasonDialog());
}

class _RejectReasonDialog extends StatefulWidget {
  const _RejectReasonDialog();

  @override
  State<_RejectReasonDialog> createState() => _RejectReasonDialogState();
}

class _RejectReasonDialogState extends State<_RejectReasonDialog> {
  final _formKey = GlobalKey<FormState>();
  final _controller = TextEditingController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _confirm() {
    if (_formKey.currentState!.validate()) {
      Navigator.of(context).pop(_controller.text.trim());
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Reject request'),
      content: Form(
        key: _formKey,
        child: TextFormField(
          controller: _controller,
          autofocus: true,
          minLines: 3,
          maxLines: 6,
          decoration: const InputDecoration(
            labelText: 'Rejection reason',
            hintText: 'The requester will see this.',
            alignLabelWithHint: true,
          ),
          validator: validateRejectionReason,
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          style: TextButton.styleFrom(foregroundColor: AppColors.inkMuted),
          child: const Text('Cancel'),
        ),
        FilledButton(
          style: FilledButton.styleFrom(
            backgroundColor: AppColors.reject,
            minimumSize: const Size(64, 44),
          ),
          onPressed: _confirm,
          child: const Text('Confirm rejection'),
        ),
      ],
    );
  }
}
