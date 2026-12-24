import { Request, Response, NextFunction } from 'express';
import validator from 'validator';
import { AppError } from '../../../errors/AppError';

export function validatorUpdateBrand(req: Request, _res: Response, next: NextFunction): void {
  const body = req.body ?? {};
  const errors: string[] = [];

  if ('name' in body && body.name !== undefined) {
    if (typeof body.name !== 'string' || validator.isEmpty(body.name.trim()) || body.name.trim().length > 50) {
      errors.push('name must be a non-empty string up to 50 chars');
    }
  }

  if ('country' in body && body.country !== undefined) {
    if (typeof body.country !== 'string' || validator.isEmpty(body.country.trim()) || body.country.trim().length > 50) {
      errors.push('country must be a non-empty string up to 50 chars');
    }
  }

  if (errors.length > 0) {
    const err = new AppError('Validation failed') as AppError & {
      statusCode?: number;
      errors?: string[];
    };
    err.statusCode = 400;
    err.errors = errors;
    return next(err);
  }

  return next();
}