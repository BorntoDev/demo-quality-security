using Rms.Application.Requests;
using Rms.Application.Tests.TestDoubles;
using Rms.Domain;
using static Rms.Application.Tests.TestDoubles.TestData;

namespace Rms.Application.Tests.Requests;

/// <summary>
/// Module 2 - no mocking library at all:
/// <list type="bullet">
///   <item>FAKE  = <see cref="InMemoryRequestsRepository"/> - a real, working implementation without a database</item>
///   <item>STUB  = <see cref="FixedClock"/> - only returns a fixed time</item>
///   <item>SPY   = <see cref="RecordingReviewNotifier"/> - records calls; the test checks them afterwards</item>
/// </list>
/// Tests read like a scenario and survive refactoring of how the service calls the repository.
/// </summary>
public class RequestsServiceFakeTests
{
    private readonly InMemoryRequestsRepository _repository;
    private readonly RecordingReviewNotifier _notifier = new();
    private readonly RequestsService _service;

    public RequestsServiceFakeTests()
    {
        var clock = new FixedClock(Now);
        _repository = new InMemoryRequestsRepository(clock);
        _service = new RequestsService(_repository, clock, _notifier);
    }

    [Fact]
    public async Task UserCreatesAndAdminRejects_RequestBecomesRejectedAndOwnerIsNotified()
    {
        var created = await _service.CreateAsync(Owner, new CreateRequestInput("  New laptop  ", "Old one is slow"));

        var rejected = await _service.RejectAsync(Admin, created.Id, "  Budget is used up  ");

        Assert.Equal("REQ-0001", created.Code);
        Assert.Equal("New laptop", created.Title); // input is trimmed before saving
        Assert.Equal(RequestStatus.Rejected, rejected.Status);
        Assert.Equal("Budget is used up", rejected.RejectionReason);
        var sent = Assert.Single(_notifier.Sent);
        Assert.Equal(Owner.Id, sent.CreatedById);
    }

    [Fact]
    public async Task ApproveAsync_SecondReviewOfSameRequest_ThrowsConflictAndNotifiesOnlyOnce()
    {
        var created = await _service.CreateAsync(Owner, new CreateRequestInput("New laptop", "Old one is slow"));
        await _service.ApproveAsync(Admin, created.Id);

        await Assert.ThrowsAsync<ConflictException>(() => _service.ApproveAsync(Admin, created.Id));
        Assert.Single(_notifier.Sent);
    }

    [Fact]
    public async Task ListAsync_User_SeesOnlyOwnRequests_AdminSeesAll()
    {
        await _service.CreateAsync(Owner, new CreateRequestInput("Mine", "d"));
        await _service.CreateAsync(OtherUser, new CreateRequestInput("Not mine", "d"));

        var ownerList = await _service.ListAsync(Owner);
        var adminList = await _service.ListAsync(Admin);

        Assert.Equal(["Mine"], ownerList.Select(r => r.Title));
        Assert.Equal(2, adminList.Count);
    }

    [Theory]
    [InlineData("REQ-0002")]
    [InlineData("2")]
    [InlineData("printer")]
    public async Task ListAsync_SearchByCodeOrText_FindsMatchingRequest(string search)
    {
        await _service.CreateAsync(Owner, new CreateRequestInput("New laptop", "d"));
        await _service.CreateAsync(Owner, new CreateRequestInput("Printer toner", "d"));

        var found = await _service.ListAsync(Admin, search: search);

        Assert.Equal("Printer toner", Assert.Single(found).Title);
    }

    [Fact]
    public async Task CreateAsync_TitleTooLong_ThrowsValidationAndSavesNothing()
    {
        var error = await Assert.ThrowsAsync<ValidationFailedException>(() =>
            _service.CreateAsync(Owner, new CreateRequestInput(new string('t', 151), "d")));

        Assert.Equal("Title must be at most 150 characters", error.Errors["title"]);
        Assert.Empty(await _service.ListAsync(Admin));
    }
}
