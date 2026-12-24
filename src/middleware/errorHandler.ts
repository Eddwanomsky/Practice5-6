import { Request, Response, NextFunction } from 'express';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (res.headersSent) {
    return;
  }

  const error = err as {
    statusCode?: number;
    status?: number;
    message?: string;
    errors?: string[];
  };

  const rawStatus = error?.statusCode ?? error?.status;
  const statusCode =
    typeof rawStatus === 'number' && Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599
      ? rawStatus
      : 500;

  const payload: { message: string; errors?: string[] } = {
    message: error?.message || 'Internal Server Error',
  };

  if (Array.isArray(error?.errors) && error.errors.length > 0) {
    payload.errors = error.errors;
  }

  res.status(statusCode).json(payload);
}