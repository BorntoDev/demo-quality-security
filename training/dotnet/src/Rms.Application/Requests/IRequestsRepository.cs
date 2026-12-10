using Rms.Domain;

namespace Rms.Application.Requests;

/// <summary>All data access for requests (port of requests.repository.ts). Services never touch storage directly.</summary>
public interface IRequestsRepository
{
    Task<RequestRecord?> FindByIdAsync(int id);

    Task<IReadOnlyList<RequestRecord>> FindManyAsync(RequestScope scope, RequestStatus? status = null, string? search = null);

    Task<RequestRecord> CreateAsync(NewRequest data);

    /// <summary>
    /// Applies a review only if the request is still PENDING. Returns null when another admin
    /// reviewed it first (the API does this with a single UPDATE ... WHERE status = 'PENDING').
    /// </summary>
    Task<RequestRecord?> ApplyReviewAsync(int id, ReviewChanges changes);
}
