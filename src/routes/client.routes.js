import { Router } from 'express';
import { createOrder, getMe, getOrders, getProducts } from '../controllers/cartController.js';
import { payOrder } from '../controllers/paymentController.js';
import { telegramAuth } from '../middlewares/auth.middleware.js';

export const clientRoutes = Router()
  .use(telegramAuth)
  .get('/me', getMe)
  .get('/products', getProducts)
  .get('/orders', getOrders)
  .post('/orders', createOrder)
  .post('/orders/:id/pay', payOrder);
