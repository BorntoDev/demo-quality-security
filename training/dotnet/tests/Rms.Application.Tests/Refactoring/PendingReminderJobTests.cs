using Microsoft.Extensions.Time.Testing;
using Moq;
using Rms.Application.Abstractions;
using Rms.Application.Refactoring.After;
using Rms.Application.Requests;
using Rms.Application.Tests.TestDoubles;
using Rms.Domain;
using static Rms.Application.Tests.TestDoubles.TestData;

namespace Rms.Application.Tests.Refactoring;

/// <summary>
/// Module 2 - refactor for testability, AFTER version. Every dependency the BEFORE class
/// created itself is now passed in:
/// FakeTimeProvider (time) - SequentialReminderIds (random) - ReminderOptions (environment) - Mock IHttpClient (network).
/// </summary>
public class PendingReminderJobTests
{
    private const string WebhookUrl = "https://hooks.example.test/rms";
    private static readonly DateTimeOffset CreatedAt = new(2026, 12, 1, 9, 0, 0, TimeSpan.Zero);

    private readonly FakeTimeProvider _time = new(CreatedAt);
    private readonly Mock<IHttpClient> _http = new();

    public PendingReminderJobTests()
    {
        _http.Setup(h => h.PostJsonAsync(It.IsAny<string>(), It.IsAny<object>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new HttpResult(200, true));
    }

    private PendingReminderJob CreateJob(string? url = WebhookUrl) =>
        new(_time, new SequentialReminderIds(), _http.Object, new ReminderOptions(url));

    [Fact]
    public async Task SendRemindersAsync_PendingForOneSecondLessThan3Days_SendsNothing()
    {
        _time.Advance(TimeSpan.FromDays(3) - TimeSpan.FromSeconds(1));

        var sent = await CreateJob().SendRemindersAsync([Request(createdAt: CreatedAt)]);

        Assert.Equal(0, sent);
        _http.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task SendRemindersAsync_PendingForExactly3Days_SendsReminderWithKnownId()
    {
        _time.Advance(TimeSpan.FromDays(3));

        var sent = await CreateJob().SendRemindersAsync([Request(id: 7, createdAt: CreatedAt)]);

        Assert.Equal(1, sent);
        _http.Verify(h => h.PostJsonAsync(
            WebhookUrl,
            new ReminderPayload("request.reminder", "RMD-000001", "REQ-0007", 3),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task SendRemindersAsync_ReviewedRequests_AreSkipped()
    {
        _time.Advance(TimeSpan.FromDays(10));
        RequestRecord[] requests =
        [
            Request(id: 1, status: RequestStatus.Approved, createdAt: CreatedAt),
            Request(id: 2, status: RequestStatus.Rejected, createdAt: CreatedAt),
            Request(id: 3, status: RequestStatus.Pending, createdAt: CreatedAt),
        ];

        var sent = await CreateJob().SendRemindersAsync(requests);

        Assert.Equal(1, sent);
    }

    [Fact]
    public async Task SendRemindersAsync_NoWebhookUrl_ReturnsZeroWithoutCallingHttp()
    {
        _time.Advance(TimeSpan.FromDays(10));

        var sent = await CreateJob(url: null).SendRemindersAsync([Request(createdAt: CreatedAt)]);

        Assert.Equal(0, sent);
        _http.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task SendRemindersAsync_WebhookReturnsError_DoesNotCountAsSent()
    {
        _time.Advance(TimeSpan.FromDays(4));
        _http.Setup(h => h.PostJsonAsync(It.IsAny<string>(), It.IsAny<object>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new HttpResult(503, false));

        var sent = await CreateJob().SendRemindersAsync([Request(createdAt: CreatedAt)]);

        Assert.Equal(0, sent);
    }
}
