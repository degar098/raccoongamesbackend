import { z } from 'zod';

export const codesSchema = z.object({
    codigos: z.array(
        z.string('Cada código debe ser texto').trim()
            .min(4, 'Cada código debe tener al menos 4 caracteres')
            .max(50, 'Cada código puede tener máximo 50 caracteres')
            .regex(/^[A-Za-z0-9-]+$/, 'Los códigos solo pueden tener letras, números y guiones'),
        'Lista de códigos requerida'
    ).min(1, 'Debes enviar al menos un código')
     .max(500, 'Puedes agregar máximo 500 códigos a la vez'),
});
