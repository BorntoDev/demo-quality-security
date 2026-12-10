namespace Rms.Domain;

public enum ReviewDecision
{
    Approve,
    Reject,
}

public enum ReviewError
{
    NotPending,
    ReasonRequired,
    ReasonTooLong,
}

/// <param name="Reason">Required when <paramref name="Decision"/> is Reject.</param>
/// <param name="Now">The current time is passed in, so tests are deterministic.</param>
public sealed record ReviewCommand(ReviewDecision Decision, int ReviewerId, DateTimeOffset Now, string? Reason = null);

public sealed record ReviewChanges(RequestStatus Status, int ReviewedById, DateTimeOffset ReviewedAt, string? RejectionReason);

/// <summary>Either <see cref="Changes"/> (Ok) or <see cref="Error"/> - mirrors <c>{ ok, changes } | { ok, error }</c>.</summary>
public sealed record ReviewResult
{
    private ReviewResult(ReviewChanges? changes, ReviewError? error)
    {
        Changes = changes;
        Error = error;
    }

    public bool Ok => Changes is not null;
    public ReviewChanges? Changes { get; }
    public ReviewError? Error { get; }

    public static ReviewResult Success(ReviewChanges changes) => new(changes, null);
    public static ReviewResult Failure(ReviewError error) => new(null, error);
}

/// <summary>
/// Approval rules: decides what a review changes, without touching the database.
/// Port of apps/api/src/requests/domain/review.ts.
/// </summary>
public static class ReviewRules
{
    public static ReviewResult DecideReview(RequestStatus currentStatus, ReviewCommand command)
    {
        var targetStatus = command.Decision == ReviewDecision.Approve ? RequestStatus.Approved : RequestStatus.Rejected;

        if (!RequestRules.CanTransition(currentStatus, targetStatus))
        {
            return ReviewResult.Failure(ReviewError.NotPending);
        }

        if (command.Decision == ReviewDecision.Approve)
        {
            return ReviewResult.Success(new ReviewChanges(RequestStatus.Approved, command.ReviewerId, command.Now, null));
        }

        // ลองทำ (Case 1): ลบ ".Trim()" แล้วรัน test
        var reason = command.Reason?.Trim() ?? string.Empty;
        if (reason.Length == 0)
        {
            return ReviewResult.Failure(ReviewError.ReasonRequired);
        }
        // ลองทำ (Case 1): เปลี่ยน ">" เป็น ">=" แล้วรัน test
        if (reason.Length > RequestLimits.RejectionReasonMaxLength)
        {
            return ReviewResult.Failure(ReviewError.ReasonTooLong);
        }

        return ReviewResult.Success(new ReviewChanges(RequestStatus.Rejected, command.ReviewerId, command.Now, reason));
    }
}
