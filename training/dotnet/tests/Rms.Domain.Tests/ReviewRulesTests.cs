using Rms.Domain;

namespace Rms.Domain.Tests;

/// <summary>
/// Module 1 - tests for ReviewRules.DecideReview (port of review.spec.ts).
/// Naming: Method_Scenario_ExpectedResult. Body: Arrange / Act / Assert.
/// </summary>
public class ReviewRulesTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 2, 10, 0, 0, TimeSpan.Zero);
    private const int AdminId = 1;

    // ---------- Happy path ----------

    [Fact]
    public void DecideReview_ApprovePendingRequest_ReturnsApprovedChangesWithReviewerAndTime()
    {
        // Arrange
        var command = new ReviewCommand(ReviewDecision.Approve, AdminId, Now);

        // Act
        var result = ReviewRules.DecideReview(RequestStatus.Pending, command);

        // Assert
        Assert.True(result.Ok);
        Assert.Equal(new ReviewChanges(RequestStatus.Approved, AdminId, Now, null), result.Changes);
    }

    [Fact]
    public void DecideReview_RejectPendingRequestWithReason_ReturnsRejectedChangesWithTrimmedReason()
    {
        var command = new ReviewCommand(ReviewDecision.Reject, AdminId, Now, "  Budget is used up  ");

        var result = ReviewRules.DecideReview(RequestStatus.Pending, command);

        Assert.True(result.Ok);
        Assert.Equal(new ReviewChanges(RequestStatus.Rejected, AdminId, Now, "Budget is used up"), result.Changes);
    }

    [Fact]
    public void DecideReview_ApproveWithReason_IgnoresReason()
    {
        var command = new ReviewCommand(ReviewDecision.Approve, AdminId, Now, "not needed");

        var result = ReviewRules.DecideReview(RequestStatus.Pending, command);

        Assert.Null(result.Changes!.RejectionReason);
    }

    // ---------- Edge cases: boundary values of the 500-character reason ----------

    [Theory]
    [InlineData(1)]
    [InlineData(499)]
    [InlineData(500)] // exactly at the limit is still valid
    public void DecideReview_ReasonLengthWithinLimit_IsAccepted(int length)
    {
        var command = new ReviewCommand(ReviewDecision.Reject, AdminId, Now, new string('x', length));

        var result = ReviewRules.DecideReview(RequestStatus.Pending, command);

        Assert.Null(result.Error); // on failure prints the actual error, e.g. "Actual: ReasonTooLong"
        Assert.Equal(length, result.Changes!.RejectionReason!.Length);
    }

    [Fact]
    public void DecideReview_ReasonOf500CharsWithSurroundingSpaces_IsAcceptedBecauseLengthIsCountedAfterTrim()
    {
        var command = new ReviewCommand(ReviewDecision.Reject, AdminId, Now, "   " + new string('x', 500) + "   ");

        var result = ReviewRules.DecideReview(RequestStatus.Pending, command);

        Assert.Null(result.Error);
    }

    // ---------- Error cases ----------

    [Theory]
    [InlineData(501)] // first invalid value
    [InlineData(2000)]
    public void DecideReview_ReasonLongerThan500_ReturnsReasonTooLong(int length)
    {
        var command = new ReviewCommand(ReviewDecision.Reject, AdminId, Now, new string('x', length));

        var result = ReviewRules.DecideReview(RequestStatus.Pending, command);

        Assert.Equal(ReviewError.ReasonTooLong, result.Error);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("\t\n")]
    public void DecideReview_RejectWithoutReason_ReturnsReasonRequired(string? reason)
    {
        var command = new ReviewCommand(ReviewDecision.Reject, AdminId, Now, reason);

        var result = ReviewRules.DecideReview(RequestStatus.Pending, command);

        Assert.Equal(ReviewError.ReasonRequired, result.Error);
    }

    [Theory]
    [InlineData(RequestStatus.Approved, ReviewDecision.Approve)]
    [InlineData(RequestStatus.Approved, ReviewDecision.Reject)]
    [InlineData(RequestStatus.Rejected, ReviewDecision.Approve)]
    [InlineData(RequestStatus.Rejected, ReviewDecision.Reject)]
    public void DecideReview_RequestAlreadyReviewed_ReturnsNotPending(RequestStatus current, ReviewDecision decision)
    {
        var command = new ReviewCommand(decision, AdminId, Now, "a valid reason");

        var result = ReviewRules.DecideReview(current, command);

        Assert.Equal(ReviewError.NotPending, result.Error);
        Assert.Null(result.Changes);
    }
}
