using Rms.Application.Abstractions;
using Rms.Application.Notifications;
using Rms.Domain;

namespace Rms.Application.Requests;

/// <summary>
/// Request workflow - simplified port of apps/api/src/requests/requests.service.ts.
/// Every method receives the authenticated actor and checks permissions itself:
/// controllers and UI are not the only line of defence.
/// All three dependencies arrive through the constructor, so tests can replace them (Module 2).
/// </summary>
public sealed class RequestsService(IRequestsRepository repository, IClock clock, IReviewNotifier notifier)
{
    public async Task<IReadOnlyList<RequestResponse>> ListAsync(Actor actor, RequestStatus? status = null, string? search = null)
    {
        var items = await repository.FindManyAsync(RequestPermissions.RequestScopeFor(actor), status, search?.Trim());
        return items.Select(RequestResponse.From).ToList();
    }

    public async Task<RequestResponse> GetByIdAsync(Actor actor, int id) =>
        RequestResponse.From(await FindVisibleRequestAsync(actor, id));

    public async Task<RequestResponse> CreateAsync(Actor actor, CreateRequestInput input)
    {
        if (!RequestPermissions.CanCreateRequest(actor))
        {
            throw new ForbiddenException("Only users can submit requests");
        }

        var errors = RequestValidation.ValidateNewRequest(input.Title, input.Description);
        if (errors.Count > 0)
        {
            throw new ValidationFailedException(errors);
        }

        var created = await repository.CreateAsync(
            new NewRequest(input.Title!.Trim(), input.Description!.Trim(), actor.Id, actor.Email));
        return RequestResponse.From(created);
    }

    public Task<RequestResponse> ApproveAsync(Actor actor, int id) => ReviewAsync(actor, id, ReviewDecision.Approve);

    public Task<RequestResponse> RejectAsync(Actor actor, int id, string? reason) => ReviewAsync(actor, id, ReviewDecision.Reject, reason);

    private async Task<RequestResponse> ReviewAsync(Actor actor, int id, ReviewDecision decision, string? reason = null)
    {
        var request = await FindVisibleRequestAsync(actor, id);
        if (actor.Role != Role.Admin)
        {
            throw new ForbiddenException("Only admins can review requests");
        }

        var result = ReviewRules.DecideReview(request.Status, new ReviewCommand(decision, actor.Id, clock.Now(), reason));
        if (!result.Ok)
        {
            throw ToReviewException(result.Error!.Value, request);
        }

        // Conditional update: returns null if another admin reviewed it in the meantime
        var updated = await repository.ApplyReviewAsync(id, result.Changes!)
            ?? throw new ConflictException("This request has already been reviewed");

        // ลองทำ (Case 2): เพิ่มบรรทัด "if (decision == ReviewDecision.Reject)" ไว้เหนือ await notifier... แล้วรัน test
        await notifier.RequestReviewedAsync(new RequestReviewedEvent(
            updated.Id,
            RequestRules.FormatRequestCode(updated.Id),
            updated.Title,
            result.Changes!.Status,
            updated.RejectionReason,
            result.Changes.ReviewedAt,
            actor.Id,
            updated.CreatedById));

        return RequestResponse.From(updated);
    }

    /// <summary>
    /// Throws 404 both when the request does not exist and when the actor may not see it,
    /// so users cannot discover which ids belong to other people.
    /// </summary>
    private async Task<RequestRecord> FindVisibleRequestAsync(Actor actor, int id)
    {
        var request = await repository.FindByIdAsync(id);
        // ลองทำ (Case 2): ลบ "|| !RequestPermissions.CanViewRequest(actor, request)" แล้วรัน test
        if (request is null || !RequestPermissions.CanViewRequest(actor, request))
        {
            throw new NotFoundException($"Request {RequestRules.FormatRequestCode(id)} was not found");
        }
        return request;
    }

    private static RequestsException ToReviewException(ReviewError error, RequestRecord request) => error switch
    {
        ReviewError.NotPending => new ConflictException(
            $"This request has already been {request.Status.ToString().ToLowerInvariant()} and cannot be reviewed again"),
        ReviewError.ReasonRequired => new ValidationFailedException(
            new Dictionary<string, string> { ["reason"] = RequestMessages.RejectionReasonRequired }),
        ReviewError.ReasonTooLong => new ValidationFailedException(
            new Dictionary<string, string> { ["reason"] = RequestMessages.RejectionReasonTooLong }),
        _ => throw new ArgumentOutOfRangeException(nameof(error), error, null),
    };
}
