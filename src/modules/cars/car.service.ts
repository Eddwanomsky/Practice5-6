import { getRepository } from 'typeorm';
import { Car, CarStatus } from '../../orm/entities/cars/Car';
import { Brand } from '../../orm/entities/brands/Brand';
import { CreateCarDto, UpdateCarDto } from './dto/create-car.dto';
import { AppError } from '../../errors/AppError';

export class CarService {
  private get carRepository() {
    return getRepository(Car);
  }

  private get brandRepository() {
    return getRepository(Brand);
  }

  private createNotFoundError(brandId: number): AppError {
    const err = new AppError(`Brand with ID ${brandId} not found`) as AppError & {
      statusCode?: number;
    };
    err.statusCode = 404;
    return err;
  }

  async create(createCarDto: CreateCarDto): Promise<Car> {
    const brand = await this.brandRepository.findOne(createCarDto.brandId);
    if (!brand) {
      throw this.createNotFoundError(createCarDto.brandId);
    }

    const { brandId: _brandId, status, ...restDto } = createCarDto;

    const car = this.carRepository.create({
      ...restDto,
      status: (status as CarStatus | undefined) ?? CarStatus.AVAILABLE,
      brand,
    });

    const saved = await this.carRepository.save(car);
    return (await this.findOne(saved.id)) ?? saved;
  }

  async findAll(): Promise<Car[]> {
    return await this.carRepository.find({ relations: ['brand'] });
  }

  async findOne(id: number): Promise<Car | undefined> {
    return await this.carRepository.findOne(id, { relations: ['brand'] });
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.carRepository.delete(id);
    return (result.affected ?? 0) > 0;
  }

  async update(id: number, updateData: UpdateCarDto): Promise<Car | undefined> {
    const existing = await this.findOne(id);
    if (!existing) {
      return undefined;
    }

    const { brandId, status, ...restUpdate } = updateData;

    if (brandId !== undefined) {
      const brand = await this.brandRepository.findOne(brandId);
      if (!brand) {
        throw this.createNotFoundError(brandId);
      }
      existing.brand = brand;
    }

    Object.assign(existing, restUpdate);
    if (status !== undefined) {
      existing.status = status as CarStatus;
    }

    const saved = await this.carRepository.save(existing);
    return (await this.findOne(saved.id)) ?? saved;
  }
}