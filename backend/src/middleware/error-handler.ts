import type { ApiErrorBody, FieldError } from '@todo/shared';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { NotFoundError, ValidationError } from '../errors';

type ExpressClientError = Error & { status: number; type?: string };

const body = (message: string, details?: FieldError[]): ApiErrorBody => ({
  error: { message, details },
});

const isExpressClientError = (err: unknown): err is ExpressClientError =>
  err instanceof Error && 'status' in err && typeof err.status === 'number' && err.status < 500;

const clientErrorMessage = (err: ExpressClientError) =>
  err.type === 'entity.parse.failed' ? 'Malformed JSON body' : err.message;

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json(body(`Route ${req.method} ${req.originalUrl} not found`));
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof ValidationError) {
    res.status(400).json(body(err.message, err.details));
  } else if (err instanceof NotFoundError) {
    res.status(404).json(body(err.message));
  } else if (isExpressClientError(err)) {
    res.status(err.status).json(body(clientErrorMessage(err)));
  } else {
    console.error(err);
    res.status(500).json(body('Internal server error'));
  }
};
