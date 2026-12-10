namespace Rms.Application.Requests;

/// <summary>Base type for errors a controller would map to an HTTP status.</summary>
public abstract class RequestsException(string message) : Exception(message);

/// <summary>HTTP 403.</summary>
public sealed class ForbiddenException(string message) : RequestsException(message);

/// <summary>HTTP 404 - also used when the actor may not see the request, so ids of other users stay hidden.</summary>
public sealed class NotFoundException(string message) : RequestsException(message);

/// <summary>HTTP 409.</summary>
public sealed class ConflictException(string message) : RequestsException(message);

/// <summary>HTTP 400 with a field -> message map (same shape as the API's <c>errors</c>).</summary>
public sealed class ValidationFailedException(IReadOnlyDictionary<string, string> errors)
    : RequestsException("Validation failed")
{
    public IReadOnlyDictionary<string, string> Errors { get; } = errors;
}
