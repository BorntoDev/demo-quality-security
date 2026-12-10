using System.Globalization;
using System.Text.RegularExpressions;

namespace Rms.Domain;

/// <summary>
/// Business rules for requests - plain functions with no framework or database
/// dependency, so they can be unit tested directly (Module 1).
/// Port of apps/api/src/requests/domain/request.rules.ts.
/// </summary>
public static partial class RequestRules
{
    /// <summary>
    /// Allowed status changes. A request starts as PENDING and can be reviewed once;
    /// APPROVED and REJECTED are final.
    /// </summary>
    private static readonly IReadOnlyDictionary<RequestStatus, RequestStatus[]> AllowedTransitions =
        new Dictionary<RequestStatus, RequestStatus[]>
        {
            [RequestStatus.Pending] = [RequestStatus.Approved, RequestStatus.Rejected],
            [RequestStatus.Approved] = [],
            [RequestStatus.Rejected] = [],
        };

    public static bool CanTransition(RequestStatus from, RequestStatus to) =>
        AllowedTransitions[from].Contains(to);

    public static bool IsFinalStatus(RequestStatus status) =>
        AllowedTransitions[status].Length == 0;

    /// <summary>Human-friendly request number shown in every client, e.g. 7 -> "REQ-0007".</summary>
    public static string FormatRequestCode(int id) =>
        // ลองทำ (Case 1): เปลี่ยน "D4" เป็น "D3" แล้วรัน test
        $"REQ-{id.ToString("D4", CultureInfo.InvariantCulture)}";

    /// <summary>
    /// Accepts "12", "REQ-12" or "req-0012" and returns 12; returns null for anything else.
    /// Lets users search by the code they see on screen.
    /// </summary>
    public static int? ParseRequestCode(string value)
    {
        // [0-9] not \d: in .NET \d also matches non-ASCII digits such as Thai "๑๒"
        var match = RequestCodePattern().Match(value.Trim());
        if (!match.Success)
        {
            return null;
        }

        var id = int.Parse(match.Groups[1].Value, CultureInfo.InvariantCulture);
        return id > 0 ? id : null;
    }

    // ลองทำ (Case 1): เปลี่ยน [0-9] เป็น \d แล้วรัน test
    [GeneratedRegex(@"^(?:req-)?0*([0-9]{1,9})$", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex RequestCodePattern();
}
