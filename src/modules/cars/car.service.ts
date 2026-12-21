import { getRepository } from 'typeorm';
import { Car, CarStatus } from '../../orm/entities/cars/Car';
import { Brand } from '../../orm/entities/brands/Brand';
import { CreateCarDto, UpdateCarDto } from './dto/create-car.dto';

export class CarService {
  private get carRepository() {
    return getRepository(Car);
  }

  private get brandRepository() {
    return getRepository(Brand);
  }

  async create(createCarDto: CreateCarDto): Promise<Car> {
    const brand = await this.brandRepository.findOne(createCarDto.brandId);
    if (!brand) {
      throw new Error(`Brand with ID ${createCarDto.brandId} not found`);
    }

    const { brandId, status, ...restDto } = createCarDto;

    const car = this.carRepository.create({
      ...restDto,
      status: status as CarStatus | undefined,
      brand,
    });

    return await this.carRepository.save(car);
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

    if (updateData.brandId !== undefined) {
      const brand = await this.brandRepository.findOne(updateData.brandId);
      if (!brand) {
        throw new Error(`Brand with ID ${updateData.brandId} not found`);
      }
      existing.brand = brand;
    }

    const { brandId, status, ...restUpdate } = updateData;

    Object.assign(existing, restUpdate);
    if (status !== undefined) {
      existing.status = status as CarStatus;
    }

    return await this.carRepository.save(existing);
  }
}