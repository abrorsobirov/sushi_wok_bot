import { Router } from 'express';
import {
  createProduct, deleteProduct, getSettings, listOrders, listProducts, login, logout, updateOrder,
  updateProduct, updateSettings, whoAmI,
} from '../controllers/adminController.js';
import { adminOnly, staffAuth } from '../middlewares/auth.middleware.js';

export const adminRoutes = Router()
  .post('/login', login)
  .post('/logout', logout)
  .use(staffAuth)
  .get('/me', whoAmI)
  .get('/orders', listOrders)
  .patch('/orders/:id', updateOrder)
  // The cashier works with orders only.
  .use(adminOnly)
  .get('/settings', getSettings)
  .patch('/settings', updateSettings)
  .get('/products', listProducts)
  .post('/products', createProduct)
  .put('/products/:id', updateProduct)
  .delete('/products/:id', deleteProduct);
