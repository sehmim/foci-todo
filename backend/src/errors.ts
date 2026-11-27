import type { FieldError } from '@todo/shared';

export class NotFoundError extends Error {}

export class ValidationError extends Error {
  readonly details: FieldError[];

  constructor(details: FieldError[]) {
    super('Validation failed');
    this.details = details;
  }
}
