import 'package:rms_mobile/core/network/api_client.dart';
import 'package:rms_mobile/features/requests/domain/request_models.dart';

/// Request endpoints. Screens depend on this class (through Provider),
/// so widget tests can provide a fake implementation.
class RequestsRepository {
  RequestsRepository(this._api);

  final ApiClient _api;

  Future<PageResult<RequestItem>> list({
    int page = 1,
    int pageSize = 20,
    RequestStatus? status,
    String? search,
    bool oldestFirst = false,
  }) async {
    final json = await _api.get(
      'requests',
      query: {
        'page': '$page',
        'pageSize': '$pageSize',
        'status': status?.apiValue,
        'search': search?.trim(),
        'sort': oldestFirst ? 'asc' : 'desc',
      },
    );
    final meta = json['meta'] as Map<String, dynamic>;
    return PageResult(
      items: (json['data'] as List<dynamic>)
          .map((item) => RequestItem.fromJson(item as Map<String, dynamic>))
          .toList(),
      page: meta['page'] as int,
      pageSize: meta['pageSize'] as int,
      total: meta['total'] as int,
      totalPages: meta['totalPages'] as int,
    );
  }

  Future<RequestItem> getById(int id) async => RequestItem.fromJson(await _api.get('requests/$id'));

  Future<RequestItem> create({required String title, required String description}) async {
    final json = await _api.post(
      'requests',
      body: {'title': title.trim(), 'description': description.trim()},
    );
    return RequestItem.fromJson(json);
  }

  Future<RequestItem> approve(int id) async =>
      RequestItem.fromJson(await _api.post('requests/$id/approve'));

  Future<RequestItem> reject(int id, String reason) async =>
      RequestItem.fromJson(await _api.post('requests/$id/reject', body: {'reason': reason.trim()}));

  Future<DashboardSummary> summary() async =>
      DashboardSummary.fromJson(await _api.get('dashboard/summary'));
}
