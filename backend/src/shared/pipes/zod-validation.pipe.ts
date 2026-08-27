import { PipeTransform } from '@nestjs/common';
import { ZodSchema } from 'zod';
import { ValidationError } from '../errors/task-errors';

/**
 * Validates and normalizes a request payload against a Zod schema
 * (spec §28). Use per-route:
 *
 *   @Body(new ZodValidationPipe(createTaskSchema)) dto: CreateTaskInput
 *
 * On failure it raises a domain ValidationError so the global filter can
 * emit the standard error envelope with per-field details.
 */
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodSchema<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new ValidationError(
        result.error.issues.map((issue) => ({
          field: issue.path.join('.') || '(root)',
          message: issue.message,
        })),
      );
    }
    return result.data;
  }
}
