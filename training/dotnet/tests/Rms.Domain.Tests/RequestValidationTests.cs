using Rms.Domain;

namespace Rms.Domain.Tests;

/// <summary>Module 1 - boundary value analysis for title (150) and description (2000).</summary>
public class RequestValidationTests
{
    private const string ValidTitle = "New laptop for development";
    private const string ValidDescription = "My current laptop is 6 years old.";

    [Fact]
    public void ValidateNewRequest_ValidTitleAndDescription_ReturnsNoErrors()
    {
        var errors = RequestValidation.ValidateNewRequest(ValidTitle, ValidDescription);

        Assert.Empty(errors);
    }

    [Theory]
    [InlineData(1)]
    [InlineData(149)]
    [InlineData(150)] // on the boundary: valid
    public void ValidateNewRequest_TitleUpTo150Chars_IsValid(int length)
    {
        var errors = RequestValidation.ValidateNewRequest(new string('t', length), ValidDescription);

        Assert.Empty(errors);
    }

    [Theory]
    [InlineData(151)] // just over the boundary: invalid
    [InlineData(1000)]
    public void ValidateNewRequest_TitleOver150Chars_ReturnsTitleTooLong(int length)
    {
        var errors = RequestValidation.ValidateNewRequest(new string('t', length), ValidDescription);

        Assert.Equal("Title must be at most 150 characters", errors["title"]);
    }

    [Fact]
    public void ValidateNewRequest_TitleOf150CharsPaddedWithSpaces_IsValidBecauseItIsTrimmedFirst()
    {
        var errors = RequestValidation.ValidateNewRequest("  " + new string('t', 150) + "  ", ValidDescription);

        Assert.Empty(errors);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("    ")]
    public void ValidateNewRequest_BlankTitle_ReturnsTitleRequired(string? title)
    {
        var errors = RequestValidation.ValidateNewRequest(title, ValidDescription);

        Assert.Equal("Title is required", errors["title"]);
    }

    [Theory]
    [InlineData(2000, false)]
    [InlineData(2001, true)]
    public void ValidateNewRequest_DescriptionAroundLimit_RejectsOnlyOver2000(int length, bool expectError)
    {
        var errors = RequestValidation.ValidateNewRequest(ValidTitle, new string('d', length));

        Assert.Equal(expectError, errors.ContainsKey("description"));
    }

    [Fact]
    public void ValidateNewRequest_BothFieldsBlank_ReturnsBothErrors()
    {
        var errors = RequestValidation.ValidateNewRequest(" ", " ");

        Assert.Equal(
            new Dictionary<string, string>
            {
                ["title"] = "Title is required",
                ["description"] = "Description is required",
            },
            errors);
    }
}
