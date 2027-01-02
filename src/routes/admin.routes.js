import { Router } from 'express';
import {
  createProduct, deleteProduct, getSettings, listOrders, listProducts, login, logout, updateOrder,
  updateProduct, updateSettings,
} from '../controllers/adminController.js';
import { messageFromPanel } from '../controllers/chatController.js';
import { showReceipt } from '../controllers/receiptController.js';
import {
  botLink, createCashier, deleteCashier, leaveBot, listCashiers, updateCashier, whoAmI,
} from '../controllers/staffController.js';
import { adminOnly, staffAuth } from '../middlewares/auth.middleware.js';

export const adminRoutes = Router()
  .post('/login', login)
  .post('/logout', logout)
  .use(staffAuth)
  .get('/me', whoAmI)
  .post('/bot-link', botLink)
  .delete('/bot-link', leaveBot)
  .get('/orders', listOrders)
  .patch('/orders/:id', updateOrder)
  .get('/orders/:id/receipt', showReceipt)
  .post('/orders/:id/message', messageFromPanel)
  // The cashier works with orders only.
  .use(adminOnly)
  .get('/settings', getSettings)
  .patch('/settings', updateSettings)
  .get('/cashiers', listCashiers)
  .post('/cashiers', createCashier)
  .patch('/cashiers/:id', updateCashier)
  .delete('/cashiers/:id', deleteCashier)
  .get('/products', listProducts)
  .post('/products', createProduct)
  .put('/products/:id', updateProduct)
  .delete('/products/:id', deleteProduct);
