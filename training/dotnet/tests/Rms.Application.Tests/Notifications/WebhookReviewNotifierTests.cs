using Microsoft.Extensions.Logging.Abstractions;
using NSubstitute;
using NSubstitute.ExceptionExtensions;
using Rms.Application.Abstractions;
using Rms.Application.Notifications;
using Rms.Domain;
using static Rms.Application.Tests.TestDoubles.TestData;

namespace Rms.Application.Tests.Notifications;

/// <summary>Module 2 - mock the HTTP client instead of calling the network (port of review-notifier.spec.ts idea).</summary>
public class WebhookReviewNotifierTests
{
    private const string WebhookUrl = "https://hooks.example.test/rms";
    private readonly IHttpClient _http = Substitute.For<IHttpClient>();

    private static readonly RequestReviewedEvent Reviewed =
        new(7, "REQ-0007", "New laptop", RequestStatus.Approved, null, Now, Admin.Id, Owner.Id);

    private WebhookReviewNotifier CreateNotifier(string? url) =>
        new(_http, new ReviewWebhookOptions(url), NullLogger<WebhookReviewNotifier>.Instance);

    [Fact]
    public async Task RequestReviewedAsync_UrlConfigured_PostsEventToWebhook()
    {
        _http.PostJsonAsync(Arg.Any<string>(), Arg.Any<object>(), Arg.Any<CancellationToken>()).Returns(new HttpResult(200, true));

        await CreateNotifier(WebhookUrl).RequestReviewedAsync(Reviewed);

        await _http.Received(1).PostJsonAsync(WebhookUrl, Arg.Any<object>(), Arg.Any<CancellationToken>());
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    public async Task RequestReviewedAsync_NoUrlConfigured_DoesNotCallHttp(string? url)
    {
        await CreateNotifier(url).RequestReviewedAsync(Reviewed);

        await _http.DidNotReceive().PostJsonAsync(Arg.Any<string>(), Arg.Any<object>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task RequestReviewedAsync_WebhookUnreachable_DoesNotThrow()
    {
        _http.PostJsonAsync(Arg.Any<string>(), Arg.Any<object>(), Arg.Any<CancellationToken>()).ThrowsAsync(new HttpRequestException("connection refused"));

        var error = await Record.ExceptionAsync(() => CreateNotifier(WebhookUrl).RequestReviewedAsync(Reviewed));

        Assert.Null(error); // a failing webhook must never fail the review
    }

    [Fact]
    public async Task RequestReviewedAsync_WebhookReturns500_DoesNotThrow()
    {
        _http.PostJsonAsync(Arg.Any<string>(), Arg.Any<object>(), Arg.Any<CancellationToken>()).Returns(new HttpResult(500, false));

        var error = await Record.ExceptionAsync(() => CreateNotifier(WebhookUrl).RequestReviewedAsync(Reviewed));

        Assert.Null(error);
    }
}
