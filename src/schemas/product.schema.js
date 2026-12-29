import { z } from 'zod';

const titulo = z.string('Título del producto requerido').trim()
    .min(1, 'Título del producto requerido');
const descripcion = z.string('Descripción del producto requerida').trim()
    .min(1, 'Descripción del producto requerida');
const estadoDescripcion = z.string().trim().optional();
const precio = z.coerce.number('Precio del producto requerido')
    .positive('El precio debe ser un número mayor a 0');
const stock = z.coerce.number('El stock debe ser un número')
    .int('El stock debe ser un número entero')
    .min(0, 'El stock no puede ser negativo');
const formato = z.enum(['fisico', 'digital'], 'Formato inválido (fisico o digital)');
const condicion = z.enum(['nuevo', 'seminuevo'], 'Condición inválida (nuevo o seminuevo)');
const plataforma = z.enum(['steam', 'playstation', 'xbox', 'nintendo'],
    'Plataforma inválida (steam, playstation, xbox o nintendo)');
const genero = z.string('Género del producto requerido').trim()
    .min(1, 'Género del producto requerido');

export const checkProductRules = (data) => {
    const errors = [];
    if (data.plataforma === 'steam' && data.formato !== 'digital') {
        errors.push('Los juegos de Steam solo pueden ser digitales');
    }
    if (data.formato === 'digital' && data.condicion === 'seminuevo') {
        errors.push('Un juego digital no puede ser seminuevo');
    }
    if (data.condicion === 'seminuevo' && !data.estadoDescripcion) {
        errors.push('Los juegos seminuevos requieren la descripción de su estado (estadoDescripcion)');
    }
    return errors;
};

export const productSchema = z.object({
    titulo,
    descripcion,
    estadoDescripcion,
    precio,
    stock: stock.default(0),
    formato,
    condicion: condicion.default('nuevo'),
    plataforma,
    genero,
}).superRefine((data, ctx) => {
    for (const message of checkProductRules(data)) {
        ctx.addIssue({ code: 'custom', message });
    }
});

export const updateProductSchema = z.object({
    titulo: titulo.optional(),
    descripcion: descripcion.optional(),
    estadoDescripcion,
    precio: precio.optional(),
    stock: stock.optional(),
    formato: z.undefined('El formato de un producto no se puede modificar').optional(),
    condicion: condicion.optional(),
    plataforma: plataforma.optional(),
    genero: genero.optional(),
});
