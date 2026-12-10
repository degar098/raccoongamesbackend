import mongoose from "mongoose";

const digitalCodeSchema = new mongoose.Schema({
    producto_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    codigo: {
        type: String,
        required: true,
        trim: true,
        unique: true
    },
    estado: {
        type: String,
        enum: ['disponible', 'vendido'],
        default: 'disponible'
    },
    detalle_pedido_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'OrderItem',
        default: null
    }
})

export default mongoose.model('DigitalCode', digitalCodeSchema);
