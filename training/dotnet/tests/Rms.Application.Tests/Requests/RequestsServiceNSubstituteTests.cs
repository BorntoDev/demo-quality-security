using NSubstitute;
using Rms.Application.Abstractions;
using Rms.Application.Notifications;
using Rms.Application.Requests;
using Rms.Domain;
using static Rms.Application.Tests.TestDoubles.TestData;

namespace Rms.Application.Tests.Requests;

/// <summary>
/// Module 2 - the same scenarios as <see cref="RequestsServiceMoqTests"/>, written with NSubstitute.
/// Moq: <c>mock.Setup(x =&gt; x.M()).Returns(v)</c> + <c>mock.Verify(..., Times.Once)</c> + <c>mock.Object</c>.
/// NSubstitute: <c>sub.M().Returns(v)</c> + <c>sub.Received(1).M()</c> - the substitute IS the interface.
/// </summary>
public class RequestsServiceNSubstituteTests
{
    private readonly IRequestsRepository _repository = Substitute.For<IRequestsRepository>();
    private readonly IClock _clock = Substitute.For<IClock>();
    private readonly IReviewNotifier _notifier = Substitute.For<IReviewNotifier>();
    private readonly RequestsService _service;

    public RequestsServiceNSubstituteTests()
    {
        _clock.Now().Returns(Now);
        _service = new RequestsService(_repository, _clock, _notifier);
    }

    [Fact]
    public async Task ApproveAsync_PendingRequest_SavesApprovedChangesUsingInjectedClock()
    {
        // Arrange
        var pending = Request(id: 7);
        var expectedChanges = new ReviewChanges(RequestStatus.Approved, Admin.Id, Now, null);
        _repository.FindByIdAsync(7).Returns(pending);
        _repository.ApplyReviewAsync(7, expectedChanges).Returns(Reviewed(pending, expectedChanges));

        // Act
        var result = await _service.ApproveAsync(Admin, 7);

        // Assert
        Assert.Equal(RequestStatus.Approved, result.Status);
        await _repository.Received(1).ApplyReviewAsync(7, expectedChanges);
    }

    [Fact]
    public async Task ApproveAsync_PendingRequest_NotifiesOnceWithReviewedEvent()
    {
        var pending = Request(id: 7);
        _repository.FindByIdAsync(7).Returns(pending);
        _repository.ApplyReviewAsync(7, Arg.Any<ReviewChanges>())
            .Returns(call => Reviewed(pending, call.Arg<ReviewChanges>()));

        await _service.ApproveAsync(Admin, 7);

        await _notifier.Received(1).RequestReviewedAsync(Arg.Is<RequestReviewedEvent>(e =>
            e.Code == "REQ-0007" &&
            e.Status == RequestStatus.Approved &&
            e.ReviewedById == Admin.Id &&
            e.ReviewedAt == Now));
    }

    [Fact]
    public async Task ApproveAsync_RequestAlreadyApproved_ThrowsConflictAndNeverSavesOrNotifies()
    {
        _repository.FindByIdAsync(7).Returns(Request(status: RequestStatus.Approved));

        await Assert.ThrowsAsync<ConflictException>(() => _service.ApproveAsync(Admin, 7));

        await _repository.DidNotReceive().ApplyReviewAsync(Arg.Any<int>(), Arg.Any<ReviewChanges>());
        await _notifier.DidNotReceive().RequestReviewedAsync(Arg.Any<RequestReviewedEvent>());
    }

    [Fact]
    public async Task GetByIdAsync_AnotherUsersRequest_ThrowsNotFoundNotForbidden()
    {
        _repository.FindByIdAsync(7).Returns(Request(createdById: Owner.Id));

        await Assert.ThrowsAsync<NotFoundException>(() => _service.GetByIdAsync(OtherUser, 7));
    }
}
