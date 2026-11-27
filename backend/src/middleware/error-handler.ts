import type { ApiErrorBody, FieldError } from '@todo/shared';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { NotFoundError, ValidationError } from '../errors';

const body = (message: string, details?: FieldError[]): ApiErrorBody => ({
  error: { message, details },
});

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json(body(`Route ${req.method} ${req.originalUrl} not found`));
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof ValidationError) {
    res.status(400).json(body(err.message, err.details));
  } else if (err instanceof NotFoundError) {
    res.status(404).json(body(err.message));
  } else if (err?.expose === true) {
    // Client errors raised by express.json(): malformed JSON, payload too large, ...
    const message = err.type === 'entity.parse.failed' ? 'Malformed JSON body' : err.message;
    res.status(err.status).json(body(message));
  } else {
    console.error(err);
    res.status(500).json(body('Internal server error')); // never leak internals to clients
  }
};
