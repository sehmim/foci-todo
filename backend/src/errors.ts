import type { FieldError } from '@todo/shared';

/** Domain errors; the error-handler middleware maps them to HTTP responses. */
export class NotFoundError extends Error {}

export class ValidationError extends Error {
  readonly details: FieldError[];

  constructor(details: FieldError[]) {
    super('Validation failed');
    this.details = details;
  }
}
