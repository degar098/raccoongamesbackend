import User from "../models/user.model.js";
import Role from "../models/roles.models.js";
import Product from "../models/product.models.js";
import Order from "../models/order.model.js";
import OrderItem from "../models/orderItem.model.js";
import DigitalCode from "../models/digitalCode.model.js";

const IVA = 0.16;
const round2 = (value) => Math.round(value * 100) / 100;

const userIsAdmin = async (userId) => {
    const user = await User.findById(userId);
    const role = user ? await Role.findById(user.role) : null;
    return !!role && role.role === process.env.SETUP_ROLE_ADMIN;
};

const buildOrder = async (order) => {
    const items = await OrderItem.find({ pedido_id: order._id })
        .populate('producto_id', 'titulo formato condicion plataforma imagen');

    const result = order.toObject();
    result.items = [];
    for (const item of items) {
        const data = item.toObject();
        if (order.estado_pago === 'pagado' && item.producto_id?.formato === 'digital') {
            const codes = await DigitalCode.find({ detalle_pedido_id: item._id });
            data.codigos = codes.map((c) => c.codigo);
        }
        result.items.push(data);
    }

    if (result.subtotal == null) {
        result.subtotal = round2(result.total / (1 + IVA));
        result.iva = round2(result.total - result.subtotal);
    }
    if (result.total_productos == null)
        result.total_productos = result.items.reduce((sum, i) => sum + i.cantidad, 0);

    return result;
};

const restoreStock = async (lines) => {
    for (const line of lines) {
        await Product.updateOne({ _id: line.producto_id }, { $inc: { stock: line.cantidad } });
    }
};

const orderHasPhysical = (items) =>
    items.some((i) => i.producto_id?.formato === 'fisico');


export const createOrder = async (req, res) => {
    const reserved = [];
    let savedOrder = null;
    try {
        const { items, metodo_pago } = req.body;

        const lines = [];
        for (const item of items) {
            const line = lines.find((l) => l.producto_id === item.producto_id);
            if (line) line.cantidad += item.cantidad;
            else lines.push({ producto_id: item.producto_id, cantidad: item.cantidad });
        }

        for (const line of lines) {
            line.product = await Product.findById(line.producto_id);
            if (!line.product) {
                return res.status(404).json({ message: ['Uno o más productos no existen'] });
            }
        }
        const hasPhysical = lines.some((l) => l.product.formato === 'fisico');
        const shipping = hasPhysical && metodo_pago === 'tarjeta';
        if (shipping && (!req.body.nombre_destinatario || !req.body.direccion_envio || !req.body.telefono_envio)) {
            return res.status(400).json({
                message: ['Los datos de envío (nombre, dirección y teléfono) son obligatorios para enviar juegos físicos']
            });
        }

        for (const line of lines.filter((l) => l.product.formato === 'digital')) {
            const available = await DigitalCode.countDocuments({
                producto_id: line.producto_id,
                estado: 'disponible'
            });
            if (available < line.cantidad) {
                return res.status(400).json({
                    message: [`No hay códigos suficientes de "${line.product.titulo}"`]
                });
            }
        }

        for (const line of lines.filter((l) => l.product.formato === 'fisico')) {
            const updated = await Product.findOneAndUpdate(
                { _id: line.producto_id, stock: { $gte: line.cantidad } },
                { $inc: { stock: -line.cantidad } }
            );
            if (!updated) {
                await restoreStock(reserved);
                return res.status(400).json({
                    message: [`No hay stock suficiente de "${line.product.titulo}"`]
                });
            }
            reserved.push(line);
        }

        const total = round2(lines.reduce((sum, l) => sum + l.product.precio * l.cantidad, 0));
        const subtotal = round2(total / (1 + IVA));
        const iva = round2(total - subtotal);
        const total_productos = lines.reduce((sum, l) => sum + l.cantidad, 0);

        const newOrder = new Order({
            usuario_id: req.user.id,
            subtotal,
            iva,
            total,
            total_productos,
            metodo_pago,
            ...(metodo_pago === 'tarjeta'
                ? { tarjeta_ultimos4: req.body.tarjeta_ultimos4 }
                : { nombre_recoge: req.body.nombre_recoge }),
            ...(shipping && {
                nombre_destinatario: req.body.nombre_destinatario,
                direccion_envio: req.body.direccion_envio,
                telefono_envio: req.body.telefono_envio
            })
        });
        savedOrder = await newOrder.save();

        for (const line of lines) {
            await OrderItem.create({
                pedido_id: savedOrder._id,
                producto_id: line.producto_id,
                cantidad: line.cantidad,
                precio_unitario: line.product.precio
            });
        }

        res.json(await buildOrder(savedOrder));
    } catch (error) {
        console.log(error);
        await restoreStock(reserved);
        if (savedOrder) {
            await OrderItem.deleteMany({ pedido_id: savedOrder._id });
            await Order.deleteOne({ _id: savedOrder._id });
        }
        res.status(500).json({ message: ['Error al crear el pedido'] });
    }
};


export const getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({ usuario_id: req.user.id }).sort({ createdAt: -1 });
        const result = [];
        for (const order of orders) result.push(await buildOrder(order));
        res.json(result);
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: ['Error al obtener los pedidos'] });
    }
};


export const getOrder = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ message: ['Pedido no encontrado'] });

        if (String(order.usuario_id) !== String(req.user.id) && !(await userIsAdmin(req.user.id))) {
            // se responde igual que si no existiera, para no revelar que el pedido existe
            return res.status(404).json({ message: ['Pedido no encontrado'] });
        }

        res.json(await buildOrder(order));
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: ['Error al obtener el pedido'] });
    }
};

export const getAllOrders = async (req, res) => {
    try {
        const filter = req.query.estatus ? { estatus: String(req.query.estatus) } : {};
        const orders = await Order.find(filter)
            .sort({ createdAt: -1 })
            .populate('usuario_id', 'username email');
        const result = [];
        for (const order of orders) result.push(await buildOrder(order));
        res.json(result);
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: ['Error al obtener los pedidos'] });
    }
};


export const confirmPayment = async (req, res) => {
    const assigned = [];
    try {
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ message: ['Pedido no encontrado'] });
        if (order.estatus !== 'pendiente' || order.estado_pago === 'pagado') {
            return res.status(400).json({ message: ['El pedido no está pendiente de pago'] });
        }

        const items = await OrderItem.find({ pedido_id: order._id }).populate('producto_id');
        for (const item of items) {
            if (item.producto_id?.formato !== 'digital') continue;
            for (let i = 0; i < item.cantidad; i++) {
                const code = await DigitalCode.findOneAndUpdate(
                    { producto_id: item.producto_id._id, estado: 'disponible' },
                    { estado: 'vendido', detalle_pedido_id: item._id }
                );
                if (!code) {
                    await DigitalCode.updateMany(
                        { _id: { $in: assigned } },
                        { estado: 'disponible', detalle_pedido_id: null }
                    );
                    return res.status(400).json({
                        message: [`Ya no hay códigos disponibles de "${item.producto_id.titulo}"`]
                    });
                }
                assigned.push(code._id);
            }
        }

        order.estado_pago = 'pagado';
        order.estatus = orderHasPhysical(items) ? 'procesando' : 'completado';
        await order.save();

        res.json(await buildOrder(order));
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: ['Error al confirmar el pago'] });
    }
};

export const updateOrderStatus = async (req, res) => {
    try {
        const { estatus } = req.body;
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ message: ['Pedido no encontrado'] });

        const admin = await userIsAdmin(req.user.id);
        const isOwner = String(order.usuario_id) === String(req.user.id);

        if (!admin && !isOwner)
            return res.status(404).json({ message: ['Pedido no encontrado'] });

        if (!admin) {
            if (estatus !== 'cancelado')
                return res.status(403).json({ message: ['Solo el administrador puede cambiar el estatus del pedido'] });
            if (order.estatus !== 'pendiente')
                return res.status(400).json({ message: ['Solo se pueden cancelar pedidos pendientes'] });
        }

        if (['entregado', 'completado', 'cancelado'].includes(order.estatus)) {
            return res.status(400).json({ message: ['El pedido ya terminó y no se puede modificar'] });
        }

        const items = await OrderItem.find({ pedido_id: order._id }).populate('producto_id');

        if (estatus === 'cancelado') {
            if (order.estado_pago === 'pagado') {
                return res.status(400).json({ message: ['No se puede cancelar un pedido pagado'] });
            }
        } else {
            if (!orderHasPhysical(items)) {
                return res.status(400).json({ message: ['Un pedido solo digital no tiene envío'] });
            }
            if (order.estado_pago !== 'pagado') {
                return res.status(400).json({ message: ['El pedido aún no está pagado'] });
            }
            const steps = order.direccion_envio
                ? ['procesando', 'enviado', 'entregado']
                : ['procesando', 'entregado'];
            if (!steps.includes(estatus)) {
                return res.status(400).json({ message: ['Un pedido para recoger en tienda no se envía'] });
            }
            if (steps.indexOf(estatus) <= steps.indexOf(order.estatus)) {
                return res.status(400).json({
                    message: [`El pedido ya está en "${order.estatus}", solo puede avanzar`]
                });
            }
        }

        const updated = await Order.findOneAndUpdate(
            { _id: order._id, estatus: order.estatus, estado_pago: order.estado_pago },
            { estatus },
            { returnDocument: 'after' }
        );
        if (!updated) {
            return res.status(409).json({ message: ['El pedido cambió mientras se actualizaba, intenta de nuevo'] });
        }

        if (estatus === 'cancelado') {
            await restoreStock(items
                .filter((i) => i.producto_id?.formato === 'fisico')
                .map((i) => ({ producto_id: i.producto_id._id, cantidad: i.cantidad })));
        }

        res.json(await buildOrder(updated));
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: ['Error al actualizar el estatus'] });
    }
};

export const deleteOrder = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ message: ['Pedido no encontrado'] });

        if (order.estatus !== 'cancelado') {
            return res.status(400).json({ message: ['Solo se pueden eliminar pedidos cancelados'] });
        }

        await OrderItem.deleteMany({ pedido_id: order._id });
        await Order.deleteOne({ _id: order._id });
        res.sendStatus(204);
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: ['Error al eliminar el pedido'] });
    }
};
