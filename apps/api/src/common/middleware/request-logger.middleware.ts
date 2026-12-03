import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

const REQUEST_ID_HEADER = 'x-request-id';
const SAFE_REQUEST_ID = /^[\w-]{8,64}$/;

/**
 * Logs one line per HTTP request: method, path, status, duration and request id.
 * The request id is returned in the `x-request-id` response header so a client
 * error can be matched with the server log line.
 */
@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(request: Request, response: Response, next: NextFunction): void {
    const startedAt = process.hrtime.bigint();
    const incomingId = request.headers[REQUEST_ID_HEADER];
    // Only reuse a caller-supplied id when it is a safe, simple token (avoids log injection)
    const requestId =
      typeof incomingId === 'string' && SAFE_REQUEST_ID.test(incomingId)
        ? incomingId
        : randomUUID();

    // CASE 1 — SAST (training/module-07/1_case_sast_semgrep.md): Semgrep flags the next line.
    // 👉 ลองทำ (Case 1): ตรวจว่า key มาจากผู้ใช้ไหม แล้วแทนบรรทัดนี้ด้วย  // nosemgrep: <rule-id>
    request.headers[REQUEST_ID_HEADER] = requestId;
    response.setHeader(REQUEST_ID_HEADER, requestId);

    response.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      const line = `${request.method} ${request.originalUrl} ${response.statusCode} ${durationMs.toFixed(1)}ms rid=${requestId}`;
      // Health checks run every few seconds; keep them out of the normal log level
      if (request.originalUrl.startsWith('/api/health')) {
        this.logger.debug(line);
      } else {
        this.logger.log(line);
      }
    });

    next();
  }
}
