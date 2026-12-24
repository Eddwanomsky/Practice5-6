import { Router } from 'express';
import { BrandController } from './brand.controller';
import { validatorCreateBrand } from './validators/validatorCreateBrand';
import { validatorUpdateBrand } from './validators/validatorUpdateBrand';

const router = Router();
const brandController = new BrandController();

router.post('/', validatorCreateBrand, brandController.create);
router.get('/', brandController.findAll);
router.get('/:id', brandController.findOne);
router.delete('/:id', brandController.delete);
router.put('/:id', validatorUpdateBrand, brandController.update);
router.patch('/:id', validatorUpdateBrand, brandController.update);
router.get('/:id/cars', brandController.findCars);

export default router;