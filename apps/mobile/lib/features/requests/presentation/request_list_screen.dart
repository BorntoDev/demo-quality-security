import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'package:rms_mobile/core/async_state.dart';
import 'package:rms_mobile/core/network/api_exception.dart';
import 'package:rms_mobile/core/theme/app_tokens.dart';
import 'package:rms_mobile/core/widgets/state_views.dart';
import 'package:rms_mobile/features/requests/data/requests_repository.dart';
import 'package:rms_mobile/features/requests/domain/request_models.dart';
import 'package:rms_mobile/features/requests/presentation/create_request_screen.dart';
import 'package:rms_mobile/features/requests/presentation/request_detail_screen.dart';
import 'package:rms_mobile/features/requests/presentation/widgets/request_tile.dart';

/// Searchable, filterable list of requests.
/// Users get their own requests; admins get every request (scoped by the API).
class RequestListScreen extends StatefulWidget {
  const RequestListScreen({
    super.key,
    required this.title,
    this.subtitle,
    this.fixedStatus,
    this.oldestFirst = false,
    this.showRequester = false,
    this.showCreateButton = false,
    this.emptyTitle = 'No requests yet',
    this.emptyMessage = 'Requests will appear here with their approval status.',
  });

  final String title;
  final String? subtitle;

  /// When set, the status filter is hidden and only this status is shown.
  final RequestStatus? fixedStatus;
  final bool oldestFirst;
  final bool showRequester;
  final bool showCreateButton;
  final String emptyTitle;
  final String emptyMessage;

  @override
  State<RequestListScreen> createState() => _RequestListScreenState();
}

class _RequestListScreenState extends State<RequestListScreen> {
  static const _pageSize = 20;

  final _searchController = TextEditingController();
  Timer? _debounce;
  RequestStatus? _status;
  AsyncState<List<RequestItem>> _state = const AsyncLoading();
  PageResult<RequestItem>? _lastPage;
  bool _isLoadingMore = false;
  int _generation = 0; // ignores responses from older searches

  bool get _hasFilters => _searchController.text.trim().isNotEmpty || _status != null;

  @override
  void initState() {
    super.initState();
    _status = widget.fixedStatus;
    _load();
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _load({bool showSpinner = true}) async {
    final generation = ++_generation;
    if (showSpinner) setState(() => _state = const AsyncLoading());
    try {
      final page = await context.read<RequestsRepository>().list(
        pageSize: _pageSize,
        status: _status,
        search: _searchController.text,
        oldestFirst: widget.oldestFirst,
      );
      if (!mounted || generation != _generation) return;
      setState(() {
        _lastPage = page;
        _state = AsyncData(page.items);
      });
    } on ApiException catch (error) {
      if (!mounted || generation != _generation) return;
      setState(() => _state = AsyncError(error.message));
    }
  }

  Future<void> _loadMore() async {
    final current = _state;
    final lastPage = _lastPage;
    if (_isLoadingMore || current is! AsyncData<List<RequestItem>> || lastPage == null) return;
    setState(() => _isLoadingMore = true);
    try {
      final page = await context.read<RequestsRepository>().list(
        page: lastPage.page + 1,
        pageSize: _pageSize,
        status: _status,
        search: _searchController.text,
        oldestFirst: widget.oldestFirst,
      );
      if (!mounted) return;
      setState(() {
        _lastPage = page;
        _state = AsyncData([...current.data, ...page.items]);
      });
    } on ApiException catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error.message)));
      }
    } finally {
      if (mounted) setState(() => _isLoadingMore = false);
    }
  }

  void _onSearchChanged(String _) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 400), _load);
  }

  void _clearFilters() {
    _searchController.clear();
    setState(() => _status = widget.fixedStatus);
    _load();
  }

  Future<void> _openDetail(RequestItem request) async {
    await Navigator.of(context)
        .push(MaterialPageRoute<void>(builder: (_) => RequestDetailScreen(requestId: request.id)));
    if (mounted) await _load(showSpinner: false);
  }

  Future<void> _openCreate() async {
    await Navigator.of(context)
        .push(MaterialPageRoute<void>(builder: (_) => const CreateRequestScreen()));
    if (mounted) await _load(showSpinner: false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.title),
        bottom: widget.subtitle == null
            ? null
            : PreferredSize(
                preferredSize: const Size.fromHeight(20),
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(
                    AppSpacing.lg,
                    0,
                    AppSpacing.lg,
                    AppSpacing.sm,
                  ),
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: Text(
                      widget.subtitle!,
                      style: const TextStyle(color: AppColors.inkMuted),
                    ),
                  ),
                ),
              ),
      ),
      floatingActionButton: widget.showCreateButton
          ? FloatingActionButton.extended(
              onPressed: _openCreate,
              icon: const Icon(Icons.add),
              label: const Text('New request'),
            )
          : null,
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.lg,
              AppSpacing.sm,
              AppSpacing.lg,
              AppSpacing.sm,
            ),
            child: TextField(
              controller: _searchController,
              onChanged: _onSearchChanged,
              textInputAction: TextInputAction.search,
              decoration: const InputDecoration(
                hintText: 'Search title, description, REQ-0001',
                prefixIcon: Icon(Icons.search),
                isDense: true,
                semanticCounterText: '',
              ),
            ),
          ),
          if (widget.fixedStatus == null)
            _StatusFilter(
              selected: _status,
              onChanged: (status) {
                setState(() => _status = status);
                _load();
              },
            ),
          const SizedBox(height: AppSpacing.sm),
          Expanded(child: _buildBody()),
        ],
      ),
    );
  }

  Widget _buildBody() {
    return switch (_state) {
      AsyncLoading() => const LoadingView(label: 'Loading requests…'),
      AsyncError(:final message) => ErrorView(
        title: 'Could not load requests',
        message: message,
        onRetry: _load,
      ),
      AsyncData(:final data) when data.isEmpty =>
        _hasFilters && widget.fixedStatus == null
            ? EmptyView(
                icon: Icons.search_off,
                title: 'No matching requests',
                message: 'Try another keyword or status.',
                action: OutlinedButton(
                  onPressed: _clearFilters,
                  child: const Text('Clear filters'),
                ),
              )
            : EmptyView(
                icon: Icons.inbox_outlined,
                title: widget.emptyTitle,
                message: widget.emptyMessage,
              ),
      AsyncData(:final data) => RefreshIndicator(
        onRefresh: () => _load(showSpinner: false),
        child: ListView.separated(
          padding: const EdgeInsets.fromLTRB(AppSpacing.lg, AppSpacing.sm, AppSpacing.lg, 96),
          itemCount: data.length + 1,
          separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.sm),
          itemBuilder: (context, index) {
            if (index == data.length) return _buildFooter(data.length);
            return RequestTile(
              request: data[index],
              showRequester: widget.showRequester,
              onTap: () => _openDetail(data[index]),
            );
          },
        ),
      ),
    };
  }

  Widget _buildFooter(int shown) {
    final page = _lastPage;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: AppSpacing.md),
      child: Column(
        children: [
          Text(
            'Showing $shown of ${page?.total ?? shown}',
            style: const TextStyle(color: AppColors.inkSubtle, fontSize: 12),
          ),
          if (page != null && page.hasMore) ...[
            const SizedBox(height: AppSpacing.sm),
            OutlinedButton(
              onPressed: _isLoadingMore ? null : _loadMore,
              child: Text(_isLoadingMore ? 'Loading…' : 'Load more'),
            ),
          ],
        ],
      ),
    );
  }
}

class _StatusFilter extends StatelessWidget {
  const _StatusFilter({required this.selected, required this.onChanged});

  final RequestStatus? selected;
  final ValueChanged<RequestStatus?> onChanged;

  @override
  Widget build(BuildContext context) {
    final options = <(String, RequestStatus?)>[
      ('All', null),
      for (final status in RequestStatus.values) (status.label, status),
    ];
    return SizedBox(
      height: 40,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: AppSpacing.lg),
        children: [
          for (final (label, status) in options)
            Padding(
              padding: const EdgeInsets.only(right: AppSpacing.sm),
              child: ChoiceChip(
                label: Text(label),
                selected: selected == status,
                onSelected: (_) => onChanged(status),
              ),
            ),
        ],
      ),
    );
  }
}
