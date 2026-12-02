import { Injectable } from '@nestjs/common';
import bcrypt from 'bcryptjs';

/** bcrypt work factor. Each +1 doubles the time needed to hash (and to brute-force). */
export const BCRYPT_ROUNDS = 10;

/**
 * Wraps bcrypt so services do not depend on the hashing library directly
 * (and tests can replace it with a fast fake).
 */
@Injectable()
export class PasswordHasher {
  /** Compared against when the user does not exist, so both paths take the same time. */
  private readonly dummyHash = bcrypt.hashSync('dummy-password-for-timing', BCRYPT_ROUNDS);

  hash(plainText: string): Promise<string> {
    return bcrypt.hash(plainText, BCRYPT_ROUNDS);
  }

  /**
   * Returns true when the password matches the hash.
   * Pass `null` when the user was not found: a comparison still runs so the
   * response time does not reveal whether an email address is registered.
   */
  async verify(plainText: string, hash: string | null): Promise<boolean> {
    const matches = await bcrypt.compare(plainText, hash ?? this.dummyHash);
    return hash !== null && matches;
  }
}
