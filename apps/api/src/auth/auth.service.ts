import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { AuthUser, JwtPayload } from '../common/auth/auth-user.js';
import type { EnvironmentVariables } from '../config/env.validation.js';
import { UsersRepository } from '../users/users.repository.js';
import type { AuthUserDto, LoginResponseDto } from './dto/auth-response.dto.js';
import { PasswordHasher } from './password-hasher.js';

/** Same message for "unknown email" and "wrong password" (no user enumeration). */
export const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService<EnvironmentVariables, true>,
  ) {}

  async login(email: string, password: string): Promise<LoginResponseDto> {
    const user = await this.users.findByEmailWithPassword(email);
    const passwordMatches = await this.passwordHasher.verify(password, user?.passwordHash ?? null);

    if (!user || !passwordMatches) {
      this.logger.warn(`Failed login attempt for "${email}"`);
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };
    const accessToken = await this.jwtService.signAsync(payload);
    this.logger.log(`User ${user.id} (${user.role}) logged in`);

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: this.config.get('JWT_EXPIRES_IN_SECONDS', { infer: true }),
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    };
  }

  /** Re-reads the user from the database, so a deleted account cannot keep using its token. */
  async getProfile(currentUser: AuthUser): Promise<AuthUserDto> {
    const user = await this.users.findById(currentUser.id);
    if (!user) {
      throw new UnauthorizedException('Account no longer exists');
    }
    return user;
  }
}
