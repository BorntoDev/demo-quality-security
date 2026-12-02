import { ApiProperty } from '@nestjs/swagger';

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;

export class PageMeta {
  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 10 })
  pageSize!: number;

  @ApiProperty({ example: 42, description: 'Total number of matching items' })
  total!: number;

  @ApiProperty({ example: 5 })
  totalPages!: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMeta;
}

/** Converts a 1-based page number into Prisma's skip/take. */
export function toSkipTake(page: number, pageSize: number): { skip: number; take: number } {
  return { skip: (page - 1) * pageSize, take: pageSize };
}

export function buildPageMeta(page: number, pageSize: number, total: number): PageMeta {
  return {
    page,
    pageSize,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
  };
}
