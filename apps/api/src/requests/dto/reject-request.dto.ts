import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trimString } from '../../common/validation/validation.js';
import { REQUEST_LIMITS, REQUEST_MESSAGES } from '../domain/request.rules.js';

export class RejectRequestDto {
  @ApiProperty({
    example: 'Budget for this quarter has already been allocated.',
    maxLength: REQUEST_LIMITS.REJECTION_REASON_MAX_LENGTH,
  })
  @Transform(trimString)
  @IsString({ message: 'Rejection reason must be a string' })
  @IsNotEmpty({ message: REQUEST_MESSAGES.REJECTION_REASON_REQUIRED })
  @MaxLength(REQUEST_LIMITS.REJECTION_REASON_MAX_LENGTH, {
    message: REQUEST_MESSAGES.REJECTION_REASON_TOO_LONG,
  })
  reason!: string;
}
