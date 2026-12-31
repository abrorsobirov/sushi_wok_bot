import { Router } from 'express';
import {
  createProduct, deleteProduct, listOrders, listProducts, updateOrder, updateProduct,
} from '../controllers/adminController.js';

export const adminRoutes = Router()
  .get('/orders', listOrders)
  .patch('/orders/:id', updateOrder)
  .get('/products', listProducts)
  .post('/products', createProduct)
  .put('/products/:id', updateProduct)
  .delete('/products/:id', deleteProduct);
