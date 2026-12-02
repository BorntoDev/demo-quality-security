import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { STATUS_CODES } from 'node:http';

/** The single error format returned by every endpoint. */
export interface ErrorResponseBody {
  statusCode: number;
  error: string;
  message: string;
  /** Field-level validation messages, e.g. { title: 'Title is required' } */
  errors?: Record<string, string>;
  path: string;
  requestId?: string;
  timestamp: string;
}

interface HttpExceptionPayload {
  message?: string | string[];
  errors?: Record<string, string>;
}

/**
 * Turns every thrown error into ErrorResponseBody.
 * Unexpected errors are logged with their stack trace but the client only sees
 * a generic 500 message, so internals (SQL, file paths…) never leak.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    const statusCode =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const { message, errors } = this.describe(exception, statusCode);
    const path = request.originalUrl.split('?')[0] ?? request.originalUrl;
    const requestId = request.headers['x-request-id'] as string | undefined;

    if (statusCode >= 500) {
      const stack = exception instanceof Error ? exception.stack : String(exception);
      this.logger.error(`${request.method} ${path} -> ${statusCode} rid=${requestId}`, stack);
    }

    const body: ErrorResponseBody = {
      statusCode,
      error: STATUS_CODES[statusCode] ?? 'Error',
      message,
      ...(errors ? { errors } : {}),
      path,
      requestId,
      timestamp: new Date().toISOString(),
    };
    response.status(statusCode).json(body);
  }

  private describe(
    exception: unknown,
    statusCode: number,
  ): { message: string; errors?: Record<string, string> } {
    if (!(exception instanceof HttpException)) {
      return { message: 'An unexpected error occurred. Please try again later.' };
    }

    const payload = exception.getResponse();
    if (typeof payload === 'string') {
      return { message: payload };
    }

    const { message, errors } = payload as HttpExceptionPayload;
    const text = Array.isArray(message) ? message.join(', ') : message;
    return { message: text ?? STATUS_CODES[statusCode] ?? 'Error', errors };
  }
}
