import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema({
    pedido_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        required: true
    },
    producto_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    cantidad: {
        type: Number,
        required: true,
        min: 1
    },
    precio_unitario: {
        type: Number,
        required: true,
        min: 0
    }
})

export default mongoose.model('OrderItem', orderItemSchema);
