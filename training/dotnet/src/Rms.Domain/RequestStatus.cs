namespace Rms.Domain;

/// <summary>Mirrors the Prisma enum <c>RequestStatus</c> used by apps/api.</summary>
public enum RequestStatus
{
    Pending,
    Approved,
    Rejected,
}

/// <summary>Mirrors the Prisma enum <c>Role</c> used by apps/api.</summary>
public enum Role
{
    User,
    Admin,
}
