import { ApiProperty } from '@nestjs/swagger';
import { PageMeta } from '../../common/pagination/pagination.js';
import { RequestStatus } from '../domain/request.rules.js';

export class UserSummaryDto {
  @ApiProperty({ example: 2 })
  id!: number;

  @ApiProperty({ example: 'Uma Patel' })
  name!: string;

  @ApiProperty({ example: 'user@example.com' })
  email!: string;
}

export class RequestResponseDto {
  @ApiProperty({ example: 12 })
  id!: number;

  @ApiProperty({ example: 'REQ-0012', description: 'Display code derived from the id' })
  code!: string;

  @ApiProperty({ example: 'New laptop for development' })
  title!: string;

  @ApiProperty({ example: 'My current laptop is 6 years old.' })
  description!: string;

  @ApiProperty({ enum: RequestStatus, example: RequestStatus.PENDING })
  status!: RequestStatus;

  @ApiProperty({ type: UserSummaryDto })
  createdBy!: UserSummaryDto;

  @ApiProperty({ type: UserSummaryDto, nullable: true })
  reviewedBy!: UserSummaryDto | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  rejectionReason!: string | null;

  @ApiProperty({ example: '2026-12-01T09:30:00.000Z' })
  createdAt!: string;

  @ApiProperty({ example: '2026-12-01T09:30:00.000Z' })
  updatedAt!: string;

  @ApiProperty({ type: String, nullable: true, example: null })
  reviewedAt!: string | null;
}

export class PaginatedRequestsDto {
  @ApiProperty({ type: [RequestResponseDto] })
  data!: RequestResponseDto[];

  @ApiProperty({ type: PageMeta })
  meta!: PageMeta;
}
