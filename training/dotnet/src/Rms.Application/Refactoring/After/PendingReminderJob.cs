using Rms.Application.Abstractions;
using Rms.Application.Requests;
using Rms.Domain;

namespace Rms.Application.Refactoring.After;

/// <summary>Settings that used to be read with Environment.GetEnvironmentVariable inside the job.</summary>
public sealed record ReminderOptions(string? WebhookUrl, int PendingDaysBeforeReminder = 3)
{
    /// <summary>Reads the environment ONCE, at the composition root (Program.cs) - never inside business code.</summary>
    public static ReminderOptions FromEnvironment() =>
        new(Environment.GetEnvironmentVariable("REVIEW_WEBHOOK_URL"));
}

/// <summary>Replaces <c>Random</c>: tests give a stub that returns a known id.</summary>
public interface IReminderIdGenerator
{
    string NewReminderId();
}

public sealed class RandomReminderIdGenerator : IReminderIdGenerator
{
    public string NewReminderId() => $"RMD-{Random.Shared.Next(100_000, 1_000_000)}";
}

/// <summary>
/// AFTER: same behaviour as <see cref="Before.PendingReminderJobBefore"/>, but time, randomness,
/// configuration and HTTP all come in through the constructor:
/// <list type="bullet">
///   <item><c>DateTime.Now</c> -> <see cref="TimeProvider"/> (built into .NET 8+; tests use FakeTimeProvider)</item>
///   <item><c>Random</c> -> <see cref="IReminderIdGenerator"/></item>
///   <item><c>Environment</c> -> <see cref="ReminderOptions"/></item>
///   <item><c>HttpClient</c> -> <see cref="IHttpClient"/></item>
/// </list>
/// Production wiring:
/// <code>
/// new PendingReminderJob(TimeProvider.System, new RandomReminderIdGenerator(),
///     new HttpClientAdapter(httpClient), ReminderOptions.FromEnvironment());
/// </code>
/// </summary>
public sealed class PendingReminderJob(
    TimeProvider time,
    IReminderIdGenerator ids,
    IHttpClient http,
    ReminderOptions options)
{
    public async Task<int> SendRemindersAsync(IEnumerable<RequestRecord> requests)
    {
        if (string.IsNullOrWhiteSpace(options.WebhookUrl))
        {
            return 0;
        }

        var now = time.GetUtcNow();
        var threshold = TimeSpan.FromDays(options.PendingDaysBeforeReminder);
        var sent = 0;
        foreach (var request in requests.Where(r => r.Status == RequestStatus.Pending))
        {
            var pendingFor = now - request.CreatedAt;
            // ลองทำ (Case 3): เปลี่ยน "<" เป็น "<=" แล้วรัน test
            if (pendingFor < threshold)
            {
                continue;
            }

            var result = await http.PostJsonAsync(options.WebhookUrl, new ReminderPayload(
                "request.reminder",
                ids.NewReminderId(),
                RequestRules.FormatRequestCode(request.Id),
                (int)pendingFor.TotalDays)).ConfigureAwait(false);
            if (result.Ok)
            {
                sent++;
            }
        }
        return sent;
    }
}

/// <summary>Body posted to the webhook. A named record (not an anonymous type) so tests can compare it.</summary>
public sealed record ReminderPayload(string Type, string ReminderId, string Code, int PendingDays);
