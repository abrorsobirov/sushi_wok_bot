import { Router } from 'express';
import {
  createProduct, deleteProduct, listOrders, listProducts, login, logout, updateOrder, updateProduct,
} from '../controllers/adminController.js';
import { adminAuth } from '../middlewares/auth.middleware.js';

export const adminRoutes = Router()
  .post('/login', login)
  .post('/logout', logout)
  .use(adminAuth)
  .get('/orders', listOrders)
  .patch('/orders/:id', updateOrder)
  .get('/products', listProducts)
  .post('/products', createProduct)
  .put('/products/:id', updateProduct)
  .delete('/products/:id', deleteProduct);
