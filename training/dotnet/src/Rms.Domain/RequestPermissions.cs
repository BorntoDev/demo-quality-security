namespace Rms.Domain;

/// <summary>The authenticated user performing an action.</summary>
public sealed record Actor(int Id, Role Role, string Email = "");

/// <summary>The two fields of a request that permissions depend on.</summary>
public interface IRequestOwnership
{
    int CreatedById { get; }
    RequestStatus Status { get; }
}

/// <summary>Filter applied to list queries; <c>CreatedById == null</c> means "every request".</summary>
public sealed record RequestScope(int? CreatedById);

/// <summary>
/// Who may do what with a request. Used by RequestsService on every call -
/// the UI hiding a button is never enough on its own.
/// Port of apps/api/src/requests/domain/request.permissions.ts.
/// </summary>
public static class RequestPermissions
{
    /// <summary>Only regular users submit requests; admins review them.</summary>
    public static bool CanCreateRequest(Actor actor) => actor.Role == Role.User;

    /// <summary>Admins see every request; users only see their own.</summary>
    public static bool CanViewRequest(Actor actor, IRequestOwnership request) =>
        // ลองทำ (Case 1): ลบ "|| request.CreatedById == actor.Id" (เหลือแค่ Admin) แล้วรัน test
        actor.Role == Role.Admin || request.CreatedById == actor.Id;

    /// <summary>Approve / Reject is allowed for admins, and only while the request is pending.</summary>
    public static bool CanReviewRequest(Actor actor, IRequestOwnership request) =>
        actor.Role == Role.Admin && request.Status == RequestStatus.Pending;

    /// <summary>Filter applied to list/count queries so users never receive other users' data.</summary>
    public static RequestScope RequestScopeFor(Actor actor) =>
        actor.Role == Role.Admin ? new RequestScope(null) : new RequestScope(actor.Id);
}
