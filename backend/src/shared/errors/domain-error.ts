/**
 * Base class for every error the domain / application layer can raise.
 *
 * Domain code throws these instead of NestJS `HttpException` so it stays
 * framework-agnostic (spec §21). The global exception filter is the single
 * place that turns them into HTTP responses (spec §30).
 */
export abstract class DomainError extends Error {
  /** Machine-readable code returned as `error` in the JSON body. */
  abstract readonly code: string;
  /** HTTP status the exception filter should use. */
  abstract readonly httpStatus: number;
  /** Optional field-level breakdown (used by validation errors). */
  readonly details?: ErrorDetail[];

  constructor(message: string, details?: ErrorDetail[]) {
    super(message);
    this.name = new.target.name;
    this.details = details;
  }
}

export interface ErrorDetail {
  field: string;
  message: string;
}
