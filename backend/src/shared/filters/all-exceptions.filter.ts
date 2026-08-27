import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ZodError } from 'zod';
import { DomainError, ErrorDetail } from '../errors/domain-error';

/**
 * Standardized error envelope returned by every failing request (spec §29).
 *
 * {
 *   "statusCode": 400,
 *   "error": "VALIDATION_ERROR",
 *   "message": "Invalid request",
 *   "details": [{ "field": "title", "message": "Title is required" }]
 * }
 */
interface ErrorResponseBody {
  statusCode: number;
  error: string;
  message: string;
  details?: ErrorDetail[];
  path: string;
  timestamp: string;
}

/**
 * Single global filter that normalizes every kind of failure into the same
 * contract (spec §30):
 *   - DomainError      -> its own code + status
 *   - ZodError         -> 400 VALIDATION_ERROR with field details
 *   - HttpException    -> its status, code derived from the status name
 *   - anything else     -> 500 INTERNAL_SERVER_ERROR (no stack in the body)
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const body = this.toBody(exception, request.url);

    if (body.statusCode >= 500) {
      // Log full detail server-side; never leak it to the client.
      this.logger.error(
        `${request.method} ${request.url} -> ${body.statusCode}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    } else {
      this.logger.warn(
        `${request.method} ${request.url} -> ${body.statusCode} ${body.error}`,
      );
    }

    response.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown, path: string): ErrorResponseBody {
    const base = { path, timestamp: new Date().toISOString() };

    if (exception instanceof DomainError) {
      return {
        ...base,
        statusCode: exception.httpStatus,
        error: exception.code,
        message: exception.message,
        details: exception.details,
      };
    }

    if (exception instanceof ZodError) {
      return {
        ...base,
        statusCode: 400,
        error: 'VALIDATION_ERROR',
        message: 'Invalid request',
        details: exception.issues.map((issue) => ({
          field: issue.path.join('.') || '(root)',
          message: issue.message,
        })),
      };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const res = exception.getResponse();
      const message =
        typeof res === 'string'
          ? res
          : ((res as Record<string, unknown>).message as string) ??
            exception.message;
      return {
        ...base,
        statusCode: status,
        error: this.statusToCode(status),
        message: Array.isArray(message) ? message.join('; ') : message,
      };
    }

    return {
      ...base,
      statusCode: 500,
      error: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
    };
  }

  private statusToCode(status: number): string {
    const map: Record<number, string> = {
      400: 'BAD_REQUEST',
      401: 'UNAUTHORIZED',
      403: 'FORBIDDEN',
      404: 'NOT_FOUND',
      409: 'CONFLICT',
      422: 'UNPROCESSABLE_ENTITY',
    };
    return map[status] ?? 'HTTP_ERROR';
  }
}
