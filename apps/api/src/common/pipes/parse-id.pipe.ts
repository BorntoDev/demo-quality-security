import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

const MAX_INT32 = 2_147_483_647;

/**
 * Validates a numeric route id (e.g. /requests/:id).
 * Rejects non-numbers, zero/negative values and values that do not fit in a
 * PostgreSQL INTEGER column — otherwise the database would raise a 500 error.
 */
@Injectable()
export class ParseIdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    if (!/^\d+$/.test(value)) {
      throw new BadRequestException('Id must be a positive integer');
    }
    const id = Number(value);
    if (id < 1 || id > MAX_INT32) {
      throw new BadRequestException('Id must be a positive integer');
    }
    return id;
  }
}
