import { Injectable } from '@nestjs/common';

/**
 * Source of the current time.
 *
 * Services ask the Clock instead of calling `new Date()` directly, so a test can
 * replace it with a fixed time:
 *
 *   { provide: Clock, useValue: { now: () => new Date('2026-01-01T00:00:00Z') } }
 */
export abstract class Clock {
  abstract now(): Date;
}

@Injectable()
export class SystemClock extends Clock {
  now(): Date {
    return new Date();
  }
}
