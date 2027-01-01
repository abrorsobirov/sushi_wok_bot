import { Router } from 'express';
import {
  createProduct, deleteProduct, getSettings, listOrders, listProducts, login, logout, updateOrder,
  updateProduct, updateSettings,
} from '../controllers/adminController.js';
import { adminAuth } from '../middlewares/auth.middleware.js';

export const adminRoutes = Router()
  .post('/login', login)
  .post('/logout', logout)
  .use(adminAuth)
  .get('/orders', listOrders)
  .patch('/orders/:id', updateOrder)
  .get('/settings', getSettings)
  .patch('/settings', updateSettings)
  .get('/products', listProducts)
  .post('/products', createProduct)
  .put('/products/:id', updateProduct)
  .delete('/products/:id', deleteProduct);
