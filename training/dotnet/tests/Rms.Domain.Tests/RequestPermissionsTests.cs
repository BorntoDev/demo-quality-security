using Rms.Domain;

namespace Rms.Domain.Tests;

/// <summary>Module 1 - permission checks by role and ownership (port of request.permissions.spec.ts).</summary>
public class RequestPermissionsTests
{
    private sealed record TestRequest(int CreatedById, RequestStatus Status) : IRequestOwnership;

    private static readonly Actor Admin = new(1, Role.Admin);
    private static readonly Actor Owner = new(2, Role.User);
    private static readonly Actor OtherUser = new(3, Role.User);

    [Fact]
    public void CanViewRequest_UserViewsOwnRequest_ReturnsTrue()
    {
        Assert.True(RequestPermissions.CanViewRequest(Owner, new TestRequest(Owner.Id, RequestStatus.Pending)));
    }

    [Fact]
    public void CanViewRequest_UserViewsAnotherUsersRequest_ReturnsFalse()
    {
        Assert.False(RequestPermissions.CanViewRequest(OtherUser, new TestRequest(Owner.Id, RequestStatus.Pending)));
    }

    [Theory]
    [InlineData(RequestStatus.Pending)]
    [InlineData(RequestStatus.Approved)]
    [InlineData(RequestStatus.Rejected)]
    public void CanViewRequest_AdminViewsAnyRequest_ReturnsTrue(RequestStatus status)
    {
        Assert.True(RequestPermissions.CanViewRequest(Admin, new TestRequest(Owner.Id, status)));
    }

    [Theory]
    [InlineData(RequestStatus.Pending, true)]
    [InlineData(RequestStatus.Approved, false)]
    [InlineData(RequestStatus.Rejected, false)]
    public void CanReviewRequest_Admin_OnlyWhenPending(RequestStatus status, bool expected)
    {
        Assert.Equal(expected, RequestPermissions.CanReviewRequest(Admin, new TestRequest(Owner.Id, status)));
    }

    [Fact]
    public void CanReviewRequest_UserReviewsOwnPendingRequest_ReturnsFalse()
    {
        Assert.False(RequestPermissions.CanReviewRequest(Owner, new TestRequest(Owner.Id, RequestStatus.Pending)));
    }

    [Fact]
    public void CanCreateRequest_User_ReturnsTrue() => Assert.True(RequestPermissions.CanCreateRequest(Owner));

    [Fact]
    public void CanCreateRequest_Admin_ReturnsFalse() => Assert.False(RequestPermissions.CanCreateRequest(Admin));

    [Fact]
    public void RequestScopeFor_User_LimitsListToOwnRequests()
    {
        Assert.Equal(new RequestScope(Owner.Id), RequestPermissions.RequestScopeFor(Owner));
    }

    [Fact]
    public void RequestScopeFor_Admin_HasNoFilter()
    {
        Assert.Equal(new RequestScope(null), RequestPermissions.RequestScopeFor(Admin));
    }
}
