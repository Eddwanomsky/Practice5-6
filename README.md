# REST API Backend

Проєкт реалізує REST API бекенд із багатошаровою архітектурою, валідацією вхідних даних через middleware, сервісним шаром на TypeORM та контрольованими відповідями через DTO.

## Архітектура проєкту та ролі шарів

1. **Middleware (Валідація):**
   - Перевіряє вхідні дані (`req.body`) перед контролером (`src/modules/cars/validators/validatorCreateCar.ts`, `validatorUpdateCar.ts`, `src/modules/brands/validators/validatorCreateBrand.ts`).
2. **Controller (Оркестрація):**
   - Приймає HTTP-запити, викликає методи сервісу, керує статусами відповіді та загортає результат у Response DTO (`src/modules/cars/car.controller.ts`, `src/modules/brands/brand.controller.ts`).
3. **Service (Бізнес-логіка):**
   - Працює з репозиторіями TypeORM (`getRepository(Car)`, `getRepository(Brand)`), перевіряє наявність зв'язаних сутностей та виконує CRUD-операції (`src/modules/cars/car.service.ts`, `src/modules/brands/brand.service.ts`).
4. **Repository / Entity (Доступ до даних):**
   - Описують сутності `Brand` і `Car` у `src/orm/entities/brands/Brand.ts` та `src/orm/entities/cars/Car.ts`, а підключення до БД налаштоване через `src/orm/dbCreateConnection.ts` та `src/orm/config/ormconfig.ts`.

## Запуск

1. `npm install`
2. `npm run migration:run`
3. `npm run dev`

---
### Опис сутностей і зв'язку

Cутності:

1. **Brand (таблиця brands)** — довідник брендів автомобілів:
   - `id` -  первинний ключ (`PrimaryGeneratedColumn`).
   - `name` - назва бренду (`varchar`, до 50 символів, обов'язкове поле).
   - `country` - країна походження бренду (`varchar`, до 50 символів, обов'язкове поле).
   - `cars` - зворотний зв'язок `OneToMany` до сутності `Car`.

2. **Car (таблиця cars)** — автомобілі:
   - `id` - первинний ключ (`PrimaryGeneratedColumn`).
   - `model` - модель авто (`varchar(50)`, обов'язкове поле).
   - `year` - рік випуску (`int`, діапазон `1900–2100`).
   - `price` - ціна (`decimal(12, 2)`, невід'ємне число).
   - `vin` - унікальний VIN-код (`varchar(17)`, `unique: true`).
   - `status` - статус (`enum`: `available`, `reserved`, `sold`; за замовчуванням `available`).
   - `brand` - зв'язок `ManyToOne` до сутності `Brand` (`@JoinColumn({ name: 'brand_id' })`, `onDelete: 'CASCADE'`).
   - `createdAt`, `updatedAt` - мітки часу.

**Тип зв'язку:** **One-to-Many (1:N)** - один бренд (Brand) може мати багато автомобілів (Car), а кожен автомобіль належить одному бренду. У таблиці cars зберігається зовнішній ключ brand_id, який посилається на brands.id. При видаленні бренду пов'язані автомобілі видаляються каскадно (ON DELETE CASCADE).

---

### Перелік ендпоінтів

#### Brands (`/api/brands`)
| Метод | Шлях | Опис | Валідація |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/brands` | Отримати список усіх брендів | Повертає масив брендів |
| `GET` | `/api/brands/:id` | Отримати бренд за ID | Повертає бренд |
| `POST` | `/api/brands` | Створити новий бренд | validatorCreateBrand (name, country обов'язкові, до 50 символів) |
| `PUT` | `/api/brands/:id` | Оновити бренд за ID | validatorUpdateBrand (перевірка переданих полів) |
| `DELETE` | `/api/brands/:id` | Видалити бренд за ID | Каскадно видаляє пов'язані авто |

#### Cars (`/api/cars`)
| Метод | Шлях | Опис | Валідація / Примітки |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/cars` | Отримати список усіх автомобілів | Завантажує зв'язок relations: [brand] |
| `GET` | `/api/cars/:id` | Отримати автомобіль за ID | Повертає авто разом із об'єктом brand |
| `POST` | `/api/cars` | Створити новий автомобіль |validatorCreateCar (model,year,price,vin,status,brandId) |
| `PUT` | `/api/cars/:id` | Оновити автомобіль за ID | validatorUpdateCar |
| `DELETE` | `/api/cars/:id` | Видалити автомобіль за ID | Повертає статус видалення |

> При помилках валідації API повертає статус 400 Bad Request з JSON-відповіддю виду,де саме є помилка у користувача { "message": "Validation failed", "errors": [] }

---
## Приклади реалізації ключових компонентів

### 1. Middleware-валідація створення автомобіля (src/modules/cars/validators/validatorCreateCar.ts)

```
import { Request, Response, NextFunction } from 'express';
import validator from 'validator';
import { AppError } from '../../../errors/AppError';

export async function validatorCreateCar(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const { model, year, price, vin, brandId } = req.body;

  if (validator.isEmpty(model || '')) {
    throw new AppError('Car model is required');
  }
  if (!year || !validator.isInt(String(year), { min: 1900, max: 2100 })) {
    throw new AppError('Valid year between 1900 and 2100 is required');
  }
  if (!price || !validator.isFloat(String(price), { gt: 0 })) {
    throw new AppError('Price must be a number greater than 0');
  }
  if (validator.isEmpty(vin || '')) {
    throw new AppError('VIN code is required');
  }
  if (!brandId || !validator.isInt(String(brandId))) {
    throw new AppError('Valid brandId is required');
  }

  return next();
}
```
### 2. Сервісний шар (src/modules/cars/car.service.ts)
```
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

  async findOne(id: number): Promise<Car undefined |> {
    return await this.carRepository.findOne(id, { relations: ['brand'] });
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.carRepository.delete(id);
    return (result.affected ?? 0) > 0;
  }

  async update(id: number, updateData: UpdateCarDto): Promise<Car undefined |> {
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
```
### 3. Сервісний шар (src/modules/cars/car.service.ts)
```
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
```

```
import { Car } from '../../orm/entities/cars/Car';

export class CarResponseDTO {
  id: number;
  model: string;
  year: number;
  price: number;
  vin: string;
  brandName?: string;

  constructor(car: Car) {
    this.id = car.id;
    this.model = car.model;
    this.year = car.year;
    this.price = car.price;
    this.vin = car.vin;
    if (car.brand) {
      this.brandName = car.brand.name;
    }
  }
}
```
---
## Перевірка у Postman
Помилка валідації (400 Bad Request): запит на створення з некоректними даними перехоплюється middleware-валідатором.
![Помилка валідації](./screenshots/postman-validation-400.png)

Успішний запит: відповідь від контролера, загорнута у CarResponseDTO.
![Успішний запит](./screenshots/postman-cars-post.png)

Отримання всіх брендів
![Успішний запит](./screenshots/get-brands.png)

Отримання всіх авто
![Успішний запит](./screenshots/get-cars.png)

Отримання всіх авто
![Успішний запит](./screenshots/get-all-cars.png)


