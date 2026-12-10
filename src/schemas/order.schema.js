import { z } from 'zod';

const PHONE_REGEX = /^[\d\s\+\-\(\)]{7,20}$/;

const itemsSchema = z.array(
    z.object({
        producto_id: z.string('Identificador de producto requerido')
            .regex(/^[0-9a-fA-F]{24}$/, 'Identificador de producto inválido'),
        cantidad: z.number('Cantidad requerida')
            .int('La cantidad debe ser un número entero')
            .positive('La cantidad debe ser un número mayor a 0'),
    }),
    'Lista de productos requerida'
).min(1, 'El pedido debe incluir al menos un producto')
 .max(100, 'El pedido tiene demasiados productos');

const cardPaymentSchema = z.object({
    items: itemsSchema,
    metodo_pago: z.literal('tarjeta'),
    tarjeta_ultimos4: z.string('Terminación de la tarjeta requerida')
        .trim()
        .regex(/^\d{4}$/, 'Terminación de tarjeta inválida'),
    nombre_destinatario: z.string().trim()
        .min(2, 'El nombre del destinatario debe tener al menos 2 caracteres')
        .max(50, 'El nombre del destinatario no puede exceder 50 caracteres')
        .optional(),
    direccion_envio: z.string().trim()
        .min(10, 'La dirección de envío debe tener al menos 10 caracteres')
        .max(200, 'La dirección de envío no puede exceder 200 caracteres')
        .optional(),
    telefono_envio: z.string().trim()
        .regex(PHONE_REGEX, 'Formato de teléfono inválido')
        .optional(),
});

const storePaymentSchema = z.object({
    items: itemsSchema,
    metodo_pago: z.literal('tienda'),
    nombre_recoge: z.string('El nombre de quien recoge es requerido')
        .trim()
        .min(3, 'El nombre de quien recoge debe tener al menos 3 caracteres')
        .max(50, 'El nombre de quien recoge no puede exceder 50 caracteres'),
});

export const orderSchema = z.discriminatedUnion('metodo_pago',
    [cardPaymentSchema, storePaymentSchema],
    'Método de pago inválido (tarjeta o tienda)'
);

export const orderStatusSchema = z.object({
    estatus: z.enum(['procesando', 'enviado', 'entregado', 'cancelado'],
        'Estatus inválido (procesando, enviado, entregado o cancelado)'),
});
