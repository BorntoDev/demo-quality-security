using Rms.Application.Abstractions;
using Rms.Domain;

namespace Rms.Application.Requests;

/// <summary>
/// Working in-memory implementation - a <b>Fake</b> in test-double terms: real behaviour, no database.
/// Used by the "Fake" tests in Module 2 and by anyone running the service without PostgreSQL.
/// </summary>
public sealed class InMemoryRequestsRepository(IClock clock) : IRequestsRepository
{
    private readonly Lock _gate = new();
    private readonly Dictionary<int, RequestRecord> _rows = [];
    private int _nextId = 1;

    public Task<RequestRecord?> FindByIdAsync(int id)
    {
        lock (_gate)
        {
            return Task.FromResult(_rows.GetValueOrDefault(id));
        }
    }

    public Task<IReadOnlyList<RequestRecord>> FindManyAsync(RequestScope scope, RequestStatus? status = null, string? search = null)
    {
        var idFromCode = string.IsNullOrWhiteSpace(search) ? null : RequestRules.ParseRequestCode(search);
        lock (_gate)
        {
            IReadOnlyList<RequestRecord> items = _rows.Values
                .Where(r => scope.CreatedById is null || r.CreatedById == scope.CreatedById)
                .Where(r => status is null || r.Status == status)
                .Where(r => string.IsNullOrWhiteSpace(search)
                    || r.Title.Contains(search, StringComparison.OrdinalIgnoreCase)
                    || r.Description.Contains(search, StringComparison.OrdinalIgnoreCase)
                    || r.Id == idFromCode)
                .OrderByDescending(r => r.CreatedAt)
                .ThenByDescending(r => r.Id)
                .ToList();
            return Task.FromResult(items);
        }
    }

    public Task<RequestRecord> CreateAsync(NewRequest data)
    {
        lock (_gate)
        {
            var row = new RequestRecord
            {
                Id = _nextId++,
                Title = data.Title,
                Description = data.Description,
                CreatedById = data.CreatedById,
                CreatedByEmail = data.CreatedByEmail,
                CreatedAt = clock.Now(),
            };
            _rows[row.Id] = row;
            return Task.FromResult(row);
        }
    }

    public Task<RequestRecord?> ApplyReviewAsync(int id, ReviewChanges changes)
    {
        lock (_gate)
        {
            if (!_rows.TryGetValue(id, out var current) || current.Status != RequestStatus.Pending)
            {
                return Task.FromResult<RequestRecord?>(null);
            }

            var updated = current with
            {
                Status = changes.Status,
                ReviewedById = changes.ReviewedById,
                ReviewedAt = changes.ReviewedAt,
                RejectionReason = changes.RejectionReason,
            };
            _rows[id] = updated;
            return Task.FromResult<RequestRecord?>(updated);
        }
    }
}
