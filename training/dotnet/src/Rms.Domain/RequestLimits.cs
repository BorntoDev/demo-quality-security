namespace Rms.Domain;

/// <summary>Port of <c>REQUEST_LIMITS</c> in apps/api/src/requests/domain/request.rules.ts.</summary>
public static class RequestLimits
{
    public const int TitleMaxLength = 150;
    public const int DescriptionMaxLength = 2000;
    public const int RejectionReasonMaxLength = 500;
    public const int SearchMaxLength = 100;
}

/// <summary>
/// Port of <c>REQUEST_MESSAGES</c>: the same user-facing text the web and mobile apps show.
/// </summary>
public static class RequestMessages
{
    public const string TitleRequired = "Title is required";
    public static readonly string TitleTooLong = $"Title must be at most {RequestLimits.TitleMaxLength} characters";
    public const string DescriptionRequired = "Description is required";
    public static readonly string DescriptionTooLong = $"Description must be at most {RequestLimits.DescriptionMaxLength} characters";
    public const string RejectionReasonRequired = "Rejection reason is required";
    public static readonly string RejectionReasonTooLong = $"Rejection reason must be at most {RequestLimits.RejectionReasonMaxLength} characters";
}
