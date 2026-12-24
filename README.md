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
---
## Перевірка у Postman
Помилка валідації створення бренду

![Помилка валідації](./screenshots/error_brand.png)

Помилка валідації створення авто

![Помилка валідації](./screenshots/error_car.png)

Успішний запит: відповідь від контролера, загорнута у CarResponseDTO.
![Успішний запит](./screenshots/postman-cars-post.png)

Отримання всіх брендів
![Успішний запит](./screenshots/get-brands.png)

Отримання всіх авто
![Успішний запит](./screenshots/get-cars.png)

Отримання всіх авто бренду
![Успішний запит](./screenshots/get-all-cars.png)


