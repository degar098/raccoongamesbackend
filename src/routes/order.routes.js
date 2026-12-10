import { Router } from "express";
import { authRequired } from "../middlewares/validateToken.js";
import { isAdmin } from "../middlewares/isAdmin.js";
import { validateId } from "../middlewares/validateId.js";
import { validateSchema } from "../middlewares/validateSchema.js";
import { orderSchema, orderStatusSchema } from "../schemas/order.schema.js";
import { createOrder, getMyOrders, getOrder, getAllOrders, confirmPayment, updateOrderStatus, deleteOrder } from "../controllers/orders.controller.js";

const router = Router();

// Cliente
router.post('/orders', authRequired, validateSchema(orderSchema), createOrder);
router.get('/orders', authRequired, getMyOrders);
// Administrador (va antes de /orders/:id para que "all" no se tome como un id)
router.get('/orders/all', authRequired, isAdmin, getAllOrders);
// Dueño del pedido o administrador (lo revisa el controlador)
router.get('/orders/:id', authRequired, validateId(), getOrder);
// Dueño (solo cancelar un pedido pendiente) o administrador (lo revisa el controlador)
router.patch('/orders/:id/status', authRequired, validateId(), validateSchema(orderStatusSchema), updateOrderStatus);
// Administrador
router.patch('/orders/:id/payment', authRequired, isAdmin, validateId(), confirmPayment);
router.delete('/orders/:id', authRequired, isAdmin, validateId(), deleteOrder);

export default router;
