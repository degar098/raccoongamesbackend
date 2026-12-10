import mongoose from "mongoose";

const PHONE_REGEX = /^[\d\s\+\-\(\)]{7,20}$/;

const orderSchema = new mongoose.Schema({
    usuario_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    subtotal: {
        type: Number,
        min: 0
    },
    iva: {
        type: Number,
        min: 0
    },
    total: {
        type: Number,
        required: true,
        min: 0
    },
    total_productos: {
        type: Number,
        min: 1
    },
    estatus: {
        type: String,
        enum: ['pendiente', 'procesando', 'enviado', 'entregado', 'completado', 'cancelado'],
        default: 'pendiente'
    },
    estado_pago: {
        type: String,
        enum: ['pendiente', 'pagado'],
        default: 'pendiente'
    },
    metodo_pago: {
        type: String,
        enum: ['tarjeta', 'tienda']
    },
    tarjeta_ultimos4: {
        type: String,
        trim: true,
        match: /^\d{4}$/
    },
    nombre_recoge: {
        type: String,
        trim: true
    },
    nombre_destinatario: {
        type: String,
        trim: true
    },
    direccion_envio: {
        type: String,
        trim: true
    },
    telefono_envio: {
        type: String,
        trim: true,
        validate: {
            validator: (value) => !value || PHONE_REGEX.test(value),
            message: (props) => `${props.value} no es un número de teléfono válido`
        }
    }
}, {
    timestamps: true
})

export default mongoose.model('Order', orderSchema);
