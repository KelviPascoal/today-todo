import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { MissingClientIdError } from '../errors/task-errors';
import { CLIENT_ID_HEADER } from './client-id.constants';

export { CLIENT_ID_HEADER };

/**
 * Injects the caller's client id:
 *
 *   findAll(@ClientId() clientId: string) { ... }
 *
 * This is the seam for future auth — swapping it for a `@CurrentUser()`
 * decorator later touches only this file and the controllers' signatures.
 */
export const ClientId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const header = request.headers[CLIENT_ID_HEADER];
    const value = Array.isArray(header) ? header[0] : header;

    if (!value || value.trim() === '') {
      throw new MissingClientIdError();
    }
    return value.trim();
  },
);
