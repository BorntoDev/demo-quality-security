using Moq;
using Rms.Application.Abstractions;
using Rms.Application.Notifications;
using Rms.Application.Requests;
using Rms.Application.Tests.TestDoubles;
using Rms.Domain;
using static Rms.Application.Tests.TestDoubles.TestData;

namespace Rms.Application.Tests.Requests;

/// <summary>
/// Module 2 - RequestsService with Moq (port of requests.service.spec.ts).
/// Repository = mock (set up + verify), clock = stub (fixed time), notifier = mock (verify it was called).
/// Compare line by line with <see cref="RequestsServiceNSubstituteTests"/>.
/// </summary>
public class RequestsServiceMoqTests
{
    private readonly Mock<IRequestsRepository> _repository = new(MockBehavior.Strict);
    private readonly Mock<IClock> _clock = new();
    private readonly Mock<IReviewNotifier> _notifier = new();
    private readonly RequestsService _service;

    public RequestsServiceMoqTests()
    {
        _clock.Setup(c => c.Now()).Returns(Now);
        _service = new RequestsService(_repository.Object, _clock.Object, _notifier.Object);
    }

    [Fact]
    public async Task ApproveAsync_PendingRequest_SavesApprovedChangesUsingInjectedClock()
    {
        // Arrange
        var pending = Request(id: 7);
        var expectedChanges = new ReviewChanges(RequestStatus.Approved, Admin.Id, Now, null);
        _repository.Setup(r => r.FindByIdAsync(7)).ReturnsAsync(pending);
        _repository.Setup(r => r.ApplyReviewAsync(7, expectedChanges)).ReturnsAsync(Reviewed(pending, expectedChanges));

        // Act
        var result = await _service.ApproveAsync(Admin, 7);

        // Assert
        Assert.Equal(RequestStatus.Approved, result.Status);
        Assert.Equal(Now, result.ReviewedAt);
        _repository.Verify(r => r.ApplyReviewAsync(7, expectedChanges), Times.Once);
    }

    [Fact]
    public async Task ApproveAsync_PendingRequest_NotifiesOnceWithReviewedEvent()
    {
        var pending = Request(id: 7);
        _repository.Setup(r => r.FindByIdAsync(7)).ReturnsAsync(pending);
        _repository.Setup(r => r.ApplyReviewAsync(7, It.IsAny<ReviewChanges>()))
            .ReturnsAsync((int _, ReviewChanges changes) => Reviewed(pending, changes));

        await _service.ApproveAsync(Admin, 7);

        _notifier.Verify(n => n.RequestReviewedAsync(It.Is<RequestReviewedEvent>(e =>
            e.Code == "REQ-0007" &&
            e.Status == RequestStatus.Approved &&
            e.ReviewedById == Admin.Id &&
            e.ReviewedAt == Now)), Times.Once);
    }

    [Fact]
    public async Task ApproveAsync_RequestAlreadyApproved_ThrowsConflictAndNeverSavesOrNotifies()
    {
        _repository.Setup(r => r.FindByIdAsync(7)).ReturnsAsync(Request(status: RequestStatus.Approved));

        var error = await Assert.ThrowsAsync<ConflictException>(() => _service.ApproveAsync(Admin, 7));

        Assert.Equal("This request has already been approved and cannot be reviewed again", error.Message);
        _repository.Verify(r => r.ApplyReviewAsync(It.IsAny<int>(), It.IsAny<ReviewChanges>()), Times.Never);
        _notifier.Verify(n => n.RequestReviewedAsync(It.IsAny<RequestReviewedEvent>()), Times.Never);
    }

    [Fact]
    public async Task ApproveAsync_AnotherAdminReviewedFirst_ThrowsConflict()
    {
        _repository.Setup(r => r.FindByIdAsync(7)).ReturnsAsync(Request());
        _repository.Setup(r => r.ApplyReviewAsync(7, It.IsAny<ReviewChanges>())).ReturnsAsync((RequestRecord?)null);

        await Assert.ThrowsAsync<ConflictException>(() => _service.ApproveAsync(Admin, 7));
        _notifier.VerifyNoOtherCalls();
    }

    [Theory]
    [InlineData(null)]
    [InlineData("   ")]
    public async Task RejectAsync_BlankReason_ThrowsValidationWithReasonMessage(string? reason)
    {
        _repository.Setup(r => r.FindByIdAsync(7)).ReturnsAsync(Request());

        var error = await Assert.ThrowsAsync<ValidationFailedException>(() => _service.RejectAsync(Admin, 7, reason));

        Assert.Equal("Rejection reason is required", error.Errors["reason"]);
    }

    [Fact]
    public async Task GetByIdAsync_AnotherUsersRequest_ThrowsNotFoundNotForbidden()
    {
        _repository.Setup(r => r.FindByIdAsync(7)).ReturnsAsync(Request(createdById: Owner.Id));

        var error = await Assert.ThrowsAsync<NotFoundException>(() => _service.GetByIdAsync(OtherUser, 7));

        Assert.Equal("Request REQ-0007 was not found", error.Message);
    }

    [Fact]
    public async Task ApproveAsync_UserApprovesOwnRequest_ThrowsForbidden()
    {
        _repository.Setup(r => r.FindByIdAsync(7)).ReturnsAsync(Request(createdById: Owner.Id));

        await Assert.ThrowsAsync<ForbiddenException>(() => _service.ApproveAsync(Owner, 7));
    }

    [Fact]
    public async Task CreateAsync_Admin_ThrowsForbiddenWithoutTouchingRepository()
    {
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            _service.CreateAsync(Admin, new CreateRequestInput("Title", "Description")));

        _repository.VerifyNoOtherCalls(); // Strict mock: any call would also have thrown
    }
}
