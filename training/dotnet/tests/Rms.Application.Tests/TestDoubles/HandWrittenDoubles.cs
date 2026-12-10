using Rms.Application.Abstractions;
using Rms.Application.Notifications;
using Rms.Application.Refactoring.After;

namespace Rms.Application.Tests.TestDoubles;

/// <summary>
/// STUB: returns a canned answer, nothing else. Tests never ask a stub "were you called?".
/// </summary>
public sealed class FixedClock(DateTimeOffset now) : IClock
{
    public DateTimeOffset Now() => now;
}

/// <summary>
/// SPY: a hand-written double that records the calls it receives, so the test can check them
/// afterwards (what Moq/NSubstitute generate for you when you "verify").
/// </summary>
public sealed class RecordingReviewNotifier : IReviewNotifier
{
    public List<RequestReviewedEvent> Sent { get; } = [];

    public Task RequestReviewedAsync(RequestReviewedEvent reviewed)
    {
        Sent.Add(reviewed);
        return Task.CompletedTask;
    }
}

/// <summary>STUB for the id generator that replaced <c>Random</c>.</summary>
public sealed class SequentialReminderIds : IReminderIdGenerator
{
    private int _next = 1;

    public string NewReminderId() => $"RMD-{_next++:D6}";
}
