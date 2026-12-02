import { ApiProperty } from '@nestjs/swagger';

export class DashboardSummaryDto {
  @ApiProperty({
    enum: ['own', 'all'],
    example: 'own',
    description: '"own" for users (their requests), "all" for admins',
  })
  scope!: 'own' | 'all';

  @ApiProperty({ example: 12 })
  total!: number;

  @ApiProperty({ example: 4 })
  pending!: number;

  @ApiProperty({ example: 6 })
  approved!: number;

  @ApiProperty({ example: 2 })
  rejected!: number;
}
