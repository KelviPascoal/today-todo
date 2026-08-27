import { DomainError, ErrorDetail } from './domain-error';

/** Requested task does not exist (or belongs to another client). */
export class TaskNotFoundError extends DomainError {
  readonly code = 'TASK_NOT_FOUND';
  readonly httpStatus = 404;

  constructor(id: string) {
    super(`Task "${id}" not found`);
  }
}

/** Payload failed schema validation. Carries per-field details (spec §29). */
export class ValidationError extends DomainError {
  readonly code = 'VALIDATION_ERROR';
  readonly httpStatus = 400;

  constructor(details: ErrorDetail[], message = 'Invalid request') {
    super(message, details);
  }
}

/**
 * The request is well-formed but not allowed in the current state
 * (e.g. reordering with ids that don't all belong to the same column).
 */
export class InvalidTaskOperationError extends DomainError {
  readonly code = 'INVALID_TASK_OPERATION';
  readonly httpStatus = 409;
}

/** No client identifier was provided on a request that needs one. */
export class MissingClientIdError extends DomainError {
  readonly code = 'MISSING_CLIENT_ID';
  readonly httpStatus = 400;

  constructor() {
    super('The "x-client-id" header is required');
  }
}
