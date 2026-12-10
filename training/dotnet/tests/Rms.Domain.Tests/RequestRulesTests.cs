using Rms.Domain;

namespace Rms.Domain.Tests;

/// <summary>Module 1 - status transitions (decision table) and request-code parsing (equivalence partitions).</summary>
public class RequestRulesTests
{
    // All 9 combinations of from x to: a small decision table, one row per InlineData.
    [Theory]
    [InlineData(RequestStatus.Pending, RequestStatus.Approved, true)]
    [InlineData(RequestStatus.Pending, RequestStatus.Rejected, true)]
    [InlineData(RequestStatus.Pending, RequestStatus.Pending, false)]
    [InlineData(RequestStatus.Approved, RequestStatus.Rejected, false)]
    [InlineData(RequestStatus.Approved, RequestStatus.Pending, false)]
    [InlineData(RequestStatus.Approved, RequestStatus.Approved, false)]
    [InlineData(RequestStatus.Rejected, RequestStatus.Approved, false)]
    [InlineData(RequestStatus.Rejected, RequestStatus.Pending, false)]
    [InlineData(RequestStatus.Rejected, RequestStatus.Rejected, false)]
    public void CanTransition_FromTo_ReturnsWhetherAllowed(RequestStatus from, RequestStatus to, bool expected)
    {
        Assert.Equal(expected, RequestRules.CanTransition(from, to));
    }

    [Theory]
    [InlineData(RequestStatus.Pending, false)]
    [InlineData(RequestStatus.Approved, true)]
    [InlineData(RequestStatus.Rejected, true)]
    public void IsFinalStatus_Status_ReturnsTrueOnlyForApprovedAndRejected(RequestStatus status, bool expected)
    {
        Assert.Equal(expected, RequestRules.IsFinalStatus(status));
    }

    [Theory]
    [InlineData(1, "REQ-0001")]
    [InlineData(7, "REQ-0007")]
    [InlineData(42, "REQ-0042")]
    [InlineData(9999, "REQ-9999")]   // last 4-digit id
    [InlineData(10000, "REQ-10000")] // grows past 4 digits instead of being cut off
    public void FormatRequestCode_Id_PadsToFourDigits(int id, string expected)
    {
        Assert.Equal(expected, RequestRules.FormatRequestCode(id));
    }

    [Theory]
    [InlineData("12", 12)]
    [InlineData("REQ-12", 12)]
    [InlineData("req-0012", 12)]
    [InlineData("  REQ-0007  ", 7)]
    [InlineData("000000001", 1)]
    [InlineData("999999999", 999_999_999)] // 9 digits: the largest accepted id
    public void ParseRequestCode_ValidCode_ReturnsId(string input, int expected)
    {
        Assert.Equal(expected, RequestRules.ParseRequestCode(input));
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("abc")]
    [InlineData("REQ-")]
    [InlineData("REQ-0")]       // id 0 is not a valid id
    [InlineData("0000")]
    [InlineData("-5")]
    [InlineData("REQ 12")]
    [InlineData("12a")]
    [InlineData("1234567890")]  // 10 digits: over the limit
    [InlineData("๑๒")]          // Thai digits are not request codes
    public void ParseRequestCode_InvalidInput_ReturnsNull(string input)
    {
        Assert.Null(RequestRules.ParseRequestCode(input));
    }
}
