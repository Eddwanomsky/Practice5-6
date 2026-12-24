import { Request, Response, NextFunction } from 'express';
import validator from 'validator';
import { AppError } from '../../../errors/AppError';

export function validatorCreateBrand(req: Request, _res: Response, next: NextFunction): void {
  const { name, country } = req.body ?? {};
  const errors: string[] = [];

  if (typeof name !== 'string' || validator.isEmpty(name.trim())) {
    errors.push('Brand name is required');
  } else if (name.trim().length > 50) {
    errors.push('name must be a non-empty string up to 50 chars');
  }

  if (typeof country !== 'string' || validator.isEmpty(country.trim())) {
    errors.push('Country is required');
  } else if (country.trim().length > 50) {
    errors.push('country must be a non-empty string up to 50 chars');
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