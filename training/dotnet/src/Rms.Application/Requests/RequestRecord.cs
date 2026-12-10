using Rms.Domain;

namespace Rms.Application.Requests;

/// <summary>A stored request (the Prisma <c>Request</c> row plus the creator's e-mail).</summary>
public sealed record RequestRecord : IRequestOwnership
{
    public required int Id { get; init; }
    public required string Title { get; init; }
    public required string Description { get; init; }
    public RequestStatus Status { get; init; } = RequestStatus.Pending;
    public required int CreatedById { get; init; }
    public string CreatedByEmail { get; init; } = "";
    public int? ReviewedById { get; init; }
    public string? RejectionReason { get; init; }
    public required DateTimeOffset CreatedAt { get; init; }
    public DateTimeOffset? ReviewedAt { get; init; }
}

public sealed record NewRequest(string Title, string Description, int CreatedById, string CreatedByEmail);

public sealed record CreateRequestInput(string? Title, string? Description);

/// <summary>API response shape (request.mapper.ts): explicit mapping, so new fields are never leaked by accident.</summary>
public sealed record RequestResponse(
    int Id,
    string Code,
    string Title,
    string Description,
    RequestStatus Status,
    int CreatedById,
    int? ReviewedById,
    string? RejectionReason,
    DateTimeOffset CreatedAt,
    DateTimeOffset? ReviewedAt)
{
    public static RequestResponse From(RequestRecord r) => new(
        r.Id,
        RequestRules.FormatRequestCode(r.Id),
        r.Title,
        r.Description,
        r.Status,
        r.CreatedById,
        r.ReviewedById,
        r.RejectionReason,
        r.CreatedAt,
        r.ReviewedAt);
}
