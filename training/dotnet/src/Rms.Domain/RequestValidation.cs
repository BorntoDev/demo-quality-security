namespace Rms.Domain;

/// <summary>
/// Validation for a new request. In apps/api these rules live on the DTO
/// (create-request.dto.ts: trim -> IsNotEmpty -> MaxLength); here they are a plain function.
/// Returns field -> message, empty when valid (same shape as the API's <c>errors</c> object).
/// </summary>
public static class RequestValidation
{
    public static IReadOnlyDictionary<string, string> ValidateNewRequest(string? title, string? description)
    {
        var errors = new Dictionary<string, string>();

        var trimmedTitle = title?.Trim() ?? string.Empty;
        if (trimmedTitle.Length == 0)
        {
            errors["title"] = RequestMessages.TitleRequired;
        }
        // ลองทำ (Case 1): เปลี่ยน ">" เป็น ">=" แล้วรัน test
        else if (trimmedTitle.Length > RequestLimits.TitleMaxLength)
        {
            errors["title"] = RequestMessages.TitleTooLong;
        }

        var trimmedDescription = description?.Trim() ?? string.Empty;
        if (trimmedDescription.Length == 0)
        {
            errors["description"] = RequestMessages.DescriptionRequired;
        }
        else if (trimmedDescription.Length > RequestLimits.DescriptionMaxLength)
        {
            errors["description"] = RequestMessages.DescriptionTooLong;
        }

        return errors;
    }
}
