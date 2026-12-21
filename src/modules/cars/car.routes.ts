import { Router } from 'express';
import { CarController } from './car.controller';
import { validatorCreateCar } from './validators/validatorCreateCar';
import { validatorUpdateCar } from './validators/validatorUpdateCar';

const router = Router();
const carController = new CarController();

router.get('/', carController.findAll);
router.get('/:id', carController.findOne);
router.post('/', validatorCreateCar, carController.create);
router.put('/:id', validatorUpdateCar, carController.update);
router.patch('/:id', validatorUpdateCar, carController.update);
router.delete('/:id', carController.delete);

export default router;