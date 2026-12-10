using Rms.Application.Refactoring.Before;
using static Rms.Application.Tests.TestDoubles.TestData;

namespace Rms.Application.Tests.Refactoring;

/// <summary>
/// Module 2 - why the BEFORE class cannot be unit tested. This is the best test we can write
/// for it, and it is not a unit test: the result depends on today's date, on an environment
/// variable of the machine, and it would POST to a real server.
/// </summary>
public class PendingReminderJobBeforeTests
{
    [Fact(Skip = "Not a unit test: needs REVIEW_WEBHOOK_URL on the machine, a real HTTP server, " +
                 "and the outcome changes with DateTime.Now. See PendingReminderJobTests for the refactored version.")]
    public async Task SendRemindersAsync_RequestPending3Days_SendsOneReminder()
    {
        // We can only pick a CreatedAt relative to the real clock and hope the test runs fast enough,
        // and we cannot check the reminder id (Random) or the body that was posted.
        var job = new PendingReminderJobBefore();

        var sent = await job.SendRemindersAsync([Request(createdAt: DateTimeOffset.Now.AddDays(-3))]);

        Assert.Equal(1, sent);
    }
}
