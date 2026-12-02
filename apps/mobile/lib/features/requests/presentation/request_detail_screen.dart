import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'package:rms_mobile/core/async_state.dart';
import 'package:rms_mobile/core/formatters.dart';
import 'package:rms_mobile/core/network/api_exception.dart';
import 'package:rms_mobile/core/theme/app_tokens.dart';
import 'package:rms_mobile/core/widgets/state_views.dart';
import 'package:rms_mobile/features/auth/presentation/auth_controller.dart';
import 'package:rms_mobile/features/requests/data/requests_repository.dart';
import 'package:rms_mobile/features/requests/domain/request_models.dart';
import 'package:rms_mobile/features/requests/domain/request_rules.dart';
import 'package:rms_mobile/features/requests/presentation/widgets/review_actions.dart';
import 'package:rms_mobile/features/requests/presentation/widgets/status_badge.dart';

class RequestDetailScreen extends StatefulWidget {
  const RequestDetailScreen({super.key, required this.requestId, this.justCreated = false});

  final int requestId;

  /// Shows "Request submitted" after creating it.
  final bool justCreated;

  @override
  State<RequestDetailScreen> createState() => _RequestDetailScreenState();
}

class _RequestDetailScreenState extends State<RequestDetailScreen> {
  AsyncState<RequestItem> _state = const AsyncLoading();
  ReviewInProgress _inProgress = ReviewInProgress.none;
  String? _successMessage;
  bool _notFound = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _state = const AsyncLoading());
    try {
      final request = await context.read<RequestsRepository>().getById(widget.requestId);
      if (mounted) setState(() => _state = AsyncData(request));
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() {
        _notFound = error.isNotFound;
        _state = AsyncError(error.message);
      });
    }
  }

  Future<void> _review(ReviewInProgress action) async {
    final repository = context.read<RequestsRepository>();
    String? reason;
    if (action == ReviewInProgress.reject) {
      reason = await showRejectReasonDialog(context);
      if (reason == null) return; // cancelled
    }

    setState(() => _inProgress = action);
    try {
      final updated = action == ReviewInProgress.approve
          ? await repository.approve(widget.requestId)
          : await repository.reject(widget.requestId, reason!);
      if (!mounted) return;
      setState(() {
        _state = AsyncData(updated);
        _successMessage = action == ReviewInProgress.approve
            ? 'Request approved'
            : 'Request rejected';
      });
    } on ApiException catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error.message)));
      }
    } finally {
      if (mounted) setState(() => _inProgress = ReviewInProgress.none);
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = _state;
    return Scaffold(
      appBar: AppBar(title: Text(state is AsyncData<RequestItem> ? state.data.code : 'Request')),
      body: switch (state) {
        AsyncLoading() => const LoadingView(label: 'Loading request…'),
        AsyncError(:final message) =>
          _notFound
              ? const EmptyView(
                  icon: Icons.find_in_page_outlined,
                  title: 'Request not found',
                  message: 'It may not exist, or you do not have access to it.',
                )
              : ErrorView(title: 'Could not load this request', message: message, onRetry: _load),
        AsyncData(:final data) => RefreshIndicator(
          onRefresh: _load,
          child: _buildContent(context, data),
        ),
      },
    );
  }

  Widget _buildContent(BuildContext context, RequestItem request) {
    final user = context.watch<AuthController>().user;
    return ListView(
      padding: const EdgeInsets.all(AppSpacing.lg),
      children: [
        if (_successMessage != null)
          _Spaced(MessageBanner.success(_successMessage!))
        else if (widget.justCreated)
          const _Spaced(MessageBanner.success('Request submitted. An admin will review it soon.')),
        _Spaced(
          Card(
            child: Padding(
              padding: const EdgeInsets.all(AppSpacing.lg),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  StatusBadge(status: request.status, large: true),
                  const SizedBox(height: AppSpacing.md),
                  Text(request.title, style: Theme.of(context).textTheme.titleLarge),
                  const SizedBox(height: AppSpacing.xs),
                  Text(request.code, style: const TextStyle(color: AppColors.inkSubtle)),
                ],
              ),
            ),
          ),
        ),
        if (request.status == RequestStatus.rejected && request.rejectionReason != null)
          _Spaced(_RejectionReason(reason: request.rejectionReason!)),
        if (user != null && canReview(user, request))
          _Spaced(
            ReviewActions(
              inProgress: _inProgress,
              onApprove: () => _review(ReviewInProgress.approve),
              onReject: () => _review(ReviewInProgress.reject),
            ),
          ),
        _Spaced(
          _SectionCard(
            title: 'Description',
            child: Text(request.description, style: const TextStyle(height: 1.5)),
          ),
        ),
        _Spaced(
          _SectionCard(
            title: 'Details',
            child: Column(
              children: [
                _DetailRow('Submitted by', request.createdBy.name, request.createdBy.email),
                _DetailRow('Submitted at', formatDateTime(request.createdAt)),
                _DetailRow(
                  'Reviewed by',
                  request.reviewedBy?.name ?? '—',
                  request.reviewedBy?.email,
                ),
                _DetailRow(
                  'Reviewed at',
                  request.reviewedAt == null ? '—' : formatDateTime(request.reviewedAt!),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _Spaced extends StatelessWidget {
  const _Spaced(this.child);

  final Widget child;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: AppSpacing.md),
    child: child,
  );
}

class _SectionCard extends StatelessWidget {
  const _SectionCard({required this.title, required this.child});

  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: AppSpacing.md),
            child,
          ],
        ),
      ),
    );
  }
}

class _DetailRow extends StatelessWidget {
  const _DetailRow(this.label, this.value, [this.secondary]);

  final String label;
  final String value;
  final String? secondary;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: AppSpacing.sm),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Text(label, style: const TextStyle(color: AppColors.inkMuted)),
          ),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Text(
                  value,
                  textAlign: TextAlign.end,
                  style: const TextStyle(fontWeight: FontWeight.w600),
                ),
                if (secondary != null)
                  Text(
                    secondary!,
                    style: const TextStyle(color: AppColors.inkSubtle, fontSize: 12),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _RejectionReason extends StatelessWidget {
  const _RejectionReason({required this.reason});

  final String reason;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.lg),
      decoration: BoxDecoration(
        color: AppColors.rejectedBg,
        border: Border.all(color: AppColors.rejectedBorder),
        borderRadius: AppRadius.lgAll,
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.comment_outlined, color: AppColors.rejectedIcon),
          const SizedBox(width: AppSpacing.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Reason for rejection',
                  style: TextStyle(color: AppColors.rejectedFg, fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: AppSpacing.xs),
                Text(reason, style: const TextStyle(height: 1.5)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
