import { Request, Response, NextFunction } from 'express';
import validator from 'validator';
import { AppError } from '../../../errors/AppError';

const ALLOWED_STATUSES = new Set(['available', 'reserved', 'sold']);

export function validatorUpdateCar(req: Request, _res: Response, next: NextFunction): void {
  const errors: string[] = [];
  const body = req.body ?? {};

  if ('model' in body && body.model !== undefined) {
    if (typeof body.model !== 'string' || !body.model.trim() || body.model.trim().length > 50) {
      errors.push('model must be a non-empty string up to 50 chars');
    }
  }
  if ('year' in body && body.year !== undefined) {
    if (body.year === null || !validator.isInt(String(body.year), { min: 1900, max: 2100 })) {
      errors.push('year must be an integer between 1900 and 2100');
    }
  }
  if ('price' in body && body.price !== undefined) {
    if (body.price === null || !validator.isFloat(String(body.price), { min: 0 })) {
      errors.push('price must be a non-negative number');
    }
  }
  if ('vin' in body && body.vin !== undefined) {
    if (typeof body.vin !== 'string' || !body.vin.trim() || body.vin.trim().length > 17) {
      errors.push('vin must be a non-empty string up to 17 chars');
    }
  }
  if ('status' in body && body.status !== undefined) {
    if (typeof body.status !== 'string' || !ALLOWED_STATUSES.has(body.status)) {
      errors.push('status must be one of: available, reserved, sold');
    }
  }
  if ('brandId' in body && body.brandId !== undefined) {
    if (body.brandId === null || !validator.isInt(String(body.brandId), { min: 1 })) {
      errors.push('brandId must be a positive integer');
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