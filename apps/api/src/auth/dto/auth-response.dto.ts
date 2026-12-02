import { ApiProperty } from '@nestjs/swagger';
import { Role } from '../../common/auth/auth-user.js';

export class AuthUserDto {
  @ApiProperty({ example: 2 })
  id!: number;

  @ApiProperty({ example: 'user@example.com' })
  email!: string;

  @ApiProperty({ example: 'Uma Patel' })
  name!: string;

  @ApiProperty({ enum: Role, example: Role.USER })
  role!: Role;
}

export class LoginResponseDto {
  @ApiProperty({ description: 'JWT access token. Send as `Authorization: Bearer <token>`' })
  accessToken!: string;

  @ApiProperty({ example: 'Bearer' })
  tokenType!: 'Bearer';

  @ApiProperty({ example: 3600, description: 'Token lifetime in seconds' })
  expiresIn!: number;

  @ApiProperty({ type: AuthUserDto })
  user!: AuthUserDto;
}
