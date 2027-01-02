import express, { Router } from 'express';
import { createOrder, getDelivery, getMe, getOrders, getProducts, searchPlace, setLanguage } from '../controllers/cartController.js';
import { payOrder } from '../controllers/paymentController.js';
import { receiptFromApp } from '../controllers/receiptController.js';
import { telegramAuth } from '../middlewares/auth.middleware.js';

export const clientRoutes = Router()
  .use(telegramAuth)
  .get('/me', getMe)
  .post('/me/language', setLanguage)
  .get('/products', getProducts)
  .post('/delivery', getDelivery)
  .post('/places', searchPlace)
  .get('/orders', getOrders)
  .post('/orders', createOrder)
  .post('/orders/:id/pay', payOrder)
  // Vercel takes at most 4.5 MB.
  .post('/orders/:id/receipt', express.raw({ type: ['image/*', 'application/pdf'], limit: '4.4mb' }), receiptFromApp);
