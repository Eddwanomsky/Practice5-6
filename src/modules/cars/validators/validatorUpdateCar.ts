import { Request, Response, NextFunction } from 'express';

const ALLOWED_STATUSES = new Set(['available', 'reserved', 'sold']);

export function validatorUpdateCar(req: Request, res: Response, next: NextFunction) {
  const errors: string[] = [];
  const body = req.body ?? {};

  if ('model' in body && (typeof body.model !== 'string' || !body.model.trim() || body.model.length > 50)) {
    errors.push('model must be a non-empty string up to 50 chars');
  }
  if ('year' in body && (!Number.isInteger(body.year) || body.year < 1900 || body.year > 2100)) {
    errors.push('year must be an integer between 1900 and 2100');
  }
  if ('price' in body && (typeof body.price !== 'number' || Number.isNaN(body.price) || body.price < 0)) {
    errors.push('price must be a non-negative number');
  }
  if ('vin' in body && (typeof body.vin !== 'string' || !body.vin.trim() || body.vin.length > 17)) {
    errors.push('vin must be a non-empty string up to 17 chars');
  }
  if ('status' in body && body.status !== undefined && !ALLOWED_STATUSES.has(body.status)) {
    errors.push('status must be one of: available, reserved, sold');
  }
  if ('brandId' in body && (!Number.isInteger(body.brandId) || body.brandId <= 0)) {
    errors.push('brandId must be a positive integer');
  }

  if (errors.length > 0) {
    return res.status(400).json({ message: 'Validation failed', errors });
  }
  return next();
}