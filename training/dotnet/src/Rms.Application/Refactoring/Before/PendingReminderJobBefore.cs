using System.Net.Http.Json;
using Rms.Application.Requests;
using Rms.Domain;

namespace Rms.Application.Refactoring.Before;

/// <summary>
/// BEFORE (Module 2 exercise): sends a reminder webhook for every request that has been
/// PENDING for 3 days or more. It works - but it cannot be unit tested, because every
/// dependency is created or read inside the method:
/// <list type="number">
///   <item><c>DateTime.Now</c> - the result changes with the day you run the test (and mixes local time with UTC)</item>
///   <item><c>Random.Shared</c> - the reminder id is different every run, so you cannot assert on it</item>
///   <item><c>Environment.GetEnvironmentVariable</c> - the result depends on the machine's environment</item>
///   <item><c>new HttpClient()</c> - a real network call; slow, flaky, and needs a server</item>
/// </list>
/// See <see cref="After.PendingReminderJob"/> for the refactored version. Do not change this class:
/// it is the "before" picture.
/// </summary>
public sealed class PendingReminderJobBefore
{
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(3) };

    public async Task<int> SendRemindersAsync(IEnumerable<RequestRecord> requests)
    {
        var url = Environment.GetEnvironmentVariable("REVIEW_WEBHOOK_URL");
        if (string.IsNullOrWhiteSpace(url))
        {
            return 0;
        }

        var sent = 0;
        foreach (var request in requests.Where(r => r.Status == RequestStatus.Pending))
        {
            var pendingFor = DateTime.Now - request.CreatedAt.LocalDateTime;
            if (pendingFor < TimeSpan.FromDays(3))
            {
                continue;
            }

            var reminderId = $"RMD-{Random.Shared.Next(100_000, 1_000_000)}";
            using var response = await Http.PostAsJsonAsync(url, new
            {
                type = "request.reminder",
                reminderId,
                code = RequestRules.FormatRequestCode(request.Id),
                pendingDays = (int)pendingFor.TotalDays,
            });
            if (response.IsSuccessStatusCode)
            {
                sent++;
            }
        }
        return sent;
    }
}
