import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
    titulo: {
        type: String,
        required: true,
        trim: true
    },
    descripcion: {
        type: String,
        required: true,
        trim: true
    },
    estadoDescripcion: {
        type: String,
        trim: true
    },
    precio: {
        type: Number,
        required: true,
        min: 0
    },
    stock: {
        type: Number,
        default: 0,
        min: 0
    },
    formato: {
        type: String,
        enum: ['fisico', 'digital'],
        required: true
    },
    condicion: {
        type: String,
        enum: ['nuevo', 'seminuevo'],
        default: 'nuevo'
    },
    plataforma: {
        type: String,
        enum: ['steam', 'playstation', 'xbox', 'nintendo'],
        required: true
    },
    genero: {
        type: String,
        required: true,
        trim: true
    },
    imagen: {
        type: String,
        required: true
    }
}, {
    timestamps: true 
})

export default mongoose.model('Product', productSchema);
