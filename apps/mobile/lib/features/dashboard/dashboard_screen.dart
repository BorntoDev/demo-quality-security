import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'package:rms_mobile/core/async_state.dart';
import 'package:rms_mobile/core/network/api_exception.dart';
import 'package:rms_mobile/core/theme/app_tokens.dart';
import 'package:rms_mobile/core/widgets/brand.dart';
import 'package:rms_mobile/core/widgets/state_views.dart';
import 'package:rms_mobile/features/auth/domain/app_user.dart';
import 'package:rms_mobile/features/requests/data/requests_repository.dart';
import 'package:rms_mobile/features/requests/domain/request_models.dart';
import 'package:rms_mobile/features/requests/presentation/create_request_screen.dart';
import 'package:rms_mobile/features/requests/presentation/request_detail_screen.dart';
import 'package:rms_mobile/features/requests/presentation/widgets/request_tile.dart';
import 'package:rms_mobile/features/requests/presentation/widgets/status_badge.dart';

typedef _DashboardData = ({DashboardSummary summary, List<RequestItem> items});

/// Summary counts + recent requests (users) or the review queue (admins).
class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key, required this.user, required this.onViewAll});

  final AppUser user;

  /// Switches to the list tab.
  final VoidCallback onViewAll;

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  AsyncState<_DashboardData> _state = const AsyncLoading();

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final repository = context.read<RequestsRepository>();
    try {
      final summaryFuture = repository.summary();
      final listFuture = widget.user.isAdmin
          ? repository.list(pageSize: 5, status: RequestStatus.pending, oldestFirst: true)
          : repository.list(pageSize: 5);
      final data = (summary: await summaryFuture, items: (await listFuture).items);
      if (mounted) setState(() => _state = AsyncData(data));
    } on ApiException catch (error) {
      if (mounted) setState(() => _state = AsyncError(error.message));
    }
  }

  Future<void> _open(Widget screen) async {
    await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => screen));
    if (mounted) await _load();
  }

  @override
  Widget build(BuildContext context) {
    final user = widget.user;
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        floatingActionButton: user.isAdmin
            ? null
            : FloatingActionButton.extended(
                onPressed: () => _open(const CreateRequestScreen()),
                icon: const Icon(Icons.add),
                label: const Text('New request'),
              ),
        body: RefreshIndicator(
          onRefresh: _load,
          child: ListView(
            padding: const EdgeInsets.only(bottom: 96),
            children: [
              GradientHeader(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const BrandMark(light: true),
                        const Spacer(),
                        _RoleChip(user: user),
                      ],
                    ),
                    const SizedBox(height: AppSpacing.xl),
                    Text(
                      user.isAdmin ? 'Hello, ${user.firstName}' : 'Welcome back, ${user.firstName}',
                      style: Theme.of(context).textTheme.headlineSmall
                          ?.copyWith(color: Colors.white),
                    ),
                    const SizedBox(height: AppSpacing.xs),
                    Text(
                      user.isAdmin
                          ? 'Every request, and what is waiting for your decision.'
                          : 'Track your requests and their approval status.',
                      style: const TextStyle(color: AppColors.softPink),
                    ),
                  ],
                ),
              ),
              Padding(padding: const EdgeInsets.all(AppSpacing.lg), child: _buildBody()),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildBody() {
    return switch (_state) {
      AsyncLoading() => const LoadingView(label: 'Loading dashboard…'),
      AsyncError(:final message) => ErrorView(
        title: 'Could not load the dashboard',
        message: message,
        onRetry: _load,
      ),
      AsyncData(:final data) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _SummaryGrid(summary: data.summary, isAdmin: widget.user.isAdmin),
          const SizedBox(height: AppSpacing.xl),
          SectionTitle(
            widget.user.isAdmin ? 'Awaiting review' : 'Recent requests',
            trailing: TextButton(onPressed: widget.onViewAll, child: const Text('View all')),
          ),
          if (data.items.isEmpty)
            Card(
              child: EmptyView(
                icon: Icons.inbox_outlined,
                title: widget.user.isAdmin ? 'All caught up' : 'No requests yet',
                message: widget.user.isAdmin
                    ? 'There are no pending requests right now.'
                    : 'Tap "New request" to submit your first one.',
              ),
            )
          else
            for (final request in data.items)
              Padding(
                padding: const EdgeInsets.only(bottom: AppSpacing.sm),
                child: RequestTile(
                  request: request,
                  showRequester: widget.user.isAdmin,
                  onTap: () => _open(RequestDetailScreen(requestId: request.id)),
                ),
              ),
        ],
      ),
    };
  }
}

class _RoleChip extends StatelessWidget {
  const _RoleChip({required this.user});

  final AppUser user;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
      decoration: BoxDecoration(
        color: user.isAdmin ? Colors.white.withValues(alpha: 0.15) : AppColors.softPink,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        user.role.label,
        style: TextStyle(
          fontWeight: FontWeight.w600,
          fontSize: 12,
          color: user.isAdmin ? Colors.white : AppColors.burgundy,
        ),
      ),
    );
  }
}

class _SummaryGrid extends StatelessWidget {
  const _SummaryGrid({required this.summary, required this.isAdmin});

  final DashboardSummary summary;
  final bool isAdmin;

  @override
  Widget build(BuildContext context) {
    final cards = [
      _SummaryCard(
        label: isAdmin ? 'All requests' : 'Total requests',
        value: summary.total,
        icon: Icons.layers_outlined,
        iconColor: Colors.white,
        tileGradient: AppGradients.gradient3,
      ),
      for (final (status, value) in [
        (RequestStatus.pending, summary.pending),
        (RequestStatus.approved, summary.approved),
        (RequestStatus.rejected, summary.rejected),
      ])
        _SummaryCard(
          label: status.label,
          value: value,
          icon: status.icon,
          iconColor: status.iconColor,
          tileColor: status.background,
        ),
    ];

    return GridView.count(
      crossAxisCount: 2,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      mainAxisSpacing: AppSpacing.md,
      crossAxisSpacing: AppSpacing.md,
      childAspectRatio: 1.45,
      children: cards,
    );
  }
}

class _SummaryCard extends StatelessWidget {
  const _SummaryCard({
    required this.label,
    required this.value,
    required this.icon,
    required this.iconColor,
    this.tileColor,
    this.tileGradient,
  });

  final String label;
  final int value;
  final IconData icon;
  final Color iconColor;
  final Color? tileColor;
  final Gradient? tileGradient;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: '$label: $value',
      excludeSemantics: true,
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.lg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      label,
                      style: const TextStyle(
                        color: AppColors.inkMuted,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ),
                  Container(
                    width: 34,
                    height: 34,
                    decoration: BoxDecoration(
                      color: tileColor,
                      gradient: tileGradient,
                      borderRadius: AppRadius.smAll,
                    ),
                    child: Icon(icon, size: 18, color: iconColor),
                  ),
                ],
              ),
              Text(
                '$value',
                style: Theme.of(context).textTheme.headlineMedium
                    ?.copyWith(fontWeight: FontWeight.w700, color: AppColors.deepBurgundy),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
