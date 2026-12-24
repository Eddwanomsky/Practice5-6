import { Request, Response, NextFunction } from 'express';
import validator from 'validator';
import { AppError } from '../../../errors/AppError';

const ALLOWED_STATUSES = new Set(['available', 'reserved', 'sold']);

export function validatorCreateCar(req: Request, _res: Response, next: NextFunction): void {
  const body = req.body ?? {};
  const { model, year, price, vin, status, brandId } = body;
  const errors: string[] = [];

  if (typeof model !== 'string' || validator.isEmpty(model.trim())) {
    errors.push('Car model is required');
  } else if (model.trim().length > 50) {
    errors.push('model must be a non-empty string up to 50 chars');
  }

  if (year === undefined || year === null || !validator.isInt(String(year), { min: 1900, max: 2100 })) {
    errors.push('Valid year between 1900 and 2100 is required');
  }

  if (price === undefined || price === null || !validator.isFloat(String(price), { min: 0 })) {
    errors.push('Price must be a non-negative number');
  }

  if (typeof vin !== 'string' || validator.isEmpty(vin.trim())) {
    errors.push('VIN code is required');
  } else if (vin.trim().length > 17) {
    errors.push('vin must be a non-empty string up to 17 chars');
  }

  if (status !== undefined && (typeof status !== 'string' || !ALLOWED_STATUSES.has(status))) {
    errors.push('status must be one of: available, reserved, sold');
  }

  if (brandId === undefined || brandId === null || !validator.isInt(String(brandId), { min: 1 })) {
    errors.push('Valid brandId is required');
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