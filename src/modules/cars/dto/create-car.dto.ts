export type CarStatus = 'available' | 'reserved' | 'sold';

export interface CreateCarDto {
  model: string;
  year: number;
  price: number;
  vin: string;
  status?: CarStatus;
  brandId: number;
}

export type UpdateCarDto = Partial<CreateCarDto>;