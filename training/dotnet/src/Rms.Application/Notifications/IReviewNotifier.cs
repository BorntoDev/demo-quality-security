using Rms.Domain;

namespace Rms.Application.Notifications;

public sealed record RequestReviewedEvent(
    int RequestId,
    string Code,
    string Title,
    RequestStatus Status,
    string? RejectionReason,
    DateTimeOffset ReviewedAt,
    int ReviewedById,
    int CreatedById);

/// <summary>Tells the outside world that a request was reviewed (port of review-notifier.ts).</summary>
public interface IReviewNotifier
{
    Task RequestReviewedAsync(RequestReviewedEvent reviewed);
}
