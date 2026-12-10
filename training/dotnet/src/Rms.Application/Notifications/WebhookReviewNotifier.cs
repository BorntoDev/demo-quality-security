using Microsoft.Extensions.Logging;
using Rms.Application.Abstractions;

namespace Rms.Application.Notifications;

/// <summary>Settings for <see cref="WebhookReviewNotifier"/>; bind from configuration at the composition root.</summary>
public sealed record ReviewWebhookOptions(string? Url);

/// <summary>
/// Sends a <c>request.reviewed</c> event to the configured webhook URL (if any).
/// A failing webhook never fails the review itself.
/// </summary>
public sealed class WebhookReviewNotifier(IHttpClient http, ReviewWebhookOptions options, ILogger<WebhookReviewNotifier> logger)
    : IReviewNotifier
{
    public async Task RequestReviewedAsync(RequestReviewedEvent reviewed)
    {
        if (string.IsNullOrWhiteSpace(options.Url))
        {
            return;
        }

        try
        {
            var result = await http.PostJsonAsync(options.Url, new { type = "request.reviewed", data = reviewed }).ConfigureAwait(false);
            if (!result.Ok)
            {
                logger.LogWarning("Webhook for {Code} returned HTTP {Status}", reviewed.Code, result.Status);
            }
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            logger.LogWarning("Webhook for {Code} failed: {Reason}", reviewed.Code, ex.Message);
        }
    }
}
