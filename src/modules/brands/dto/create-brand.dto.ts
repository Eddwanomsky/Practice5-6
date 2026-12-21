export interface CreateBrandDto {
  name: string;
  country: string;
}

export type UpdateBrandDto = Partial<CreateBrandDto>;