import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../../common/pagination/pagination.js';
import { REQUEST_LIMITS, RequestStatus } from '../domain/request.rules.js';

export const SORT_ORDERS = ['asc', 'desc'] as const;
export type SortOrder = (typeof SORT_ORDERS)[number];

export class ListRequestsQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @Type(() => Number)
  @IsInt({ message: 'page must be an integer' })
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: MAX_PAGE_SIZE, default: DEFAULT_PAGE_SIZE })
  @Type(() => Number)
  @IsInt({ message: 'pageSize must be an integer' })
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  pageSize = DEFAULT_PAGE_SIZE;

  @ApiPropertyOptional({ enum: RequestStatus })
  @IsOptional()
  @IsEnum(RequestStatus, { message: 'status must be one of PENDING, APPROVED, REJECTED' })
  status?: RequestStatus;

  @ApiPropertyOptional({
    description:
      'Matches title or description (case-insensitive), or a request code such as REQ-0012',
    maxLength: REQUEST_LIMITS.SEARCH_MAX_LENGTH,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined,
  )
  @IsString()
  @MaxLength(REQUEST_LIMITS.SEARCH_MAX_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: SORT_ORDERS, default: 'desc', description: 'Sort by creation date' })
  @IsOptional()
  @IsIn(SORT_ORDERS)
  sort: SortOrder = 'desc';
}
