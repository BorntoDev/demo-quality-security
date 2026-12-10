using Rms.Application.Requests;
using Rms.Domain;

namespace Rms.Application.Tests.TestDoubles;

/// <summary>Shared sample data (clearly fake: example.com addresses, fixed ids).</summary>
public static class TestData
{
    public static readonly DateTimeOffset Now = new(2026, 12, 2, 10, 0, 0, TimeSpan.Zero);

    public static readonly Actor Admin = new(1, Role.Admin, "admin@example.com");
    public static readonly Actor Owner = new(2, Role.User, "user@example.com");
    public static readonly Actor OtherUser = new(3, Role.User, "other@example.com");

    /// <summary>Builder with sensible defaults - override only what the test is about.</summary>
    public static RequestRecord Request(
        int id = 7,
        RequestStatus status = RequestStatus.Pending,
        int createdById = 2,
        DateTimeOffset? createdAt = null) => new()
        {
            Id = id,
            Title = "New laptop",
            Description = "Old one is slow",
            Status = status,
            CreatedById = createdById,
            CreatedByEmail = "user@example.com",
            CreatedAt = createdAt ?? new DateTimeOffset(2026, 12, 1, 0, 0, 0, TimeSpan.Zero),
        };

    public static RequestRecord Reviewed(RequestRecord request, ReviewChanges changes) => request with
    {
        Status = changes.Status,
        ReviewedById = changes.ReviewedById,
        ReviewedAt = changes.ReviewedAt,
        RejectionReason = changes.RejectionReason,
    };
}
