import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trimString } from '../../common/validation/validation.js';
import { REQUEST_LIMITS, REQUEST_MESSAGES } from '../domain/request.rules.js';

export class CreateRequestDto {
  @ApiProperty({
    example: 'New laptop for development',
    maxLength: REQUEST_LIMITS.TITLE_MAX_LENGTH,
  })
  @Transform(trimString) // "   " becomes "" and fails @IsNotEmpty
  @IsString({ message: 'Title must be a string' })
  @IsNotEmpty({ message: REQUEST_MESSAGES.TITLE_REQUIRED })
  @MaxLength(REQUEST_LIMITS.TITLE_MAX_LENGTH, { message: REQUEST_MESSAGES.TITLE_TOO_LONG })
  title!: string;

  @ApiProperty({
    example: 'My current laptop is 6 years old and cannot run the local Docker stack.',
    maxLength: REQUEST_LIMITS.DESCRIPTION_MAX_LENGTH,
  })
  @Transform(trimString)
  @IsString({ message: 'Description must be a string' })
  @IsNotEmpty({ message: REQUEST_MESSAGES.DESCRIPTION_REQUIRED })
  @MaxLength(REQUEST_LIMITS.DESCRIPTION_MAX_LENGTH, {
    message: REQUEST_MESSAGES.DESCRIPTION_TOO_LONG,
  })
  description!: string;
}
