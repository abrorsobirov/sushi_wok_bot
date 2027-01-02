import { Router } from 'express';
import { createOrder, getMe, getOrders, getProducts, setLanguage } from '../controllers/cartController.js';
import { payOrder } from '../controllers/paymentController.js';
import { telegramAuth } from '../middlewares/auth.middleware.js';

export const clientRoutes = Router()
  .use(telegramAuth)
  .get('/me', getMe)
  .post('/me/language', setLanguage)
  .get('/products', getProducts)
  .get('/orders', getOrders)
  .post('/orders', createOrder)
  .post('/orders/:id/pay', payOrder);
