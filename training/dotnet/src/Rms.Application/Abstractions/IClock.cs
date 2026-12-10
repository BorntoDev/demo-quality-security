namespace Rms.Application.Abstractions;

/// <summary>
/// Source of the current time - port of apps/api/src/common/clock/clock.ts.
/// Services ask the clock instead of calling <c>DateTimeOffset.UtcNow</c> directly,
/// so a test can replace it with a fixed time.
/// (.NET 8+ also ships <see cref="TimeProvider"/>; see Refactoring/After for that style.)
/// </summary>
public interface IClock
{
    DateTimeOffset Now();
}

public sealed class SystemClock : IClock
{
    public DateTimeOffset Now() => DateTimeOffset.UtcNow;
}
