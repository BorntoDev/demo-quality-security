import { Global, Module } from '@nestjs/common';
import { Clock, SystemClock } from './clock/clock.js';
import { FetchHttpClient, HttpClient } from './http/http-client.js';

/**
 * Infrastructure dependencies shared by every feature module.
 * They are bound to abstract classes, so tests can swap the implementation.
 */
@Global()
@Module({
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: HttpClient, useClass: FetchHttpClient },
  ],
  exports: [Clock, HttpClient],
})
export class CommonModule {}
