import zod from "zod";

export const registerSchema = zod.object({
    username: zod.string('Nombre de usuario requerido')
    .min(5, {
        error:'El nombre de usuario debe tener al menos 5 caracteres'
    }),
    email: zod.email({
        error:(email)=>email.input===undefined?'Correo electrónico requerido':'Correo electrónico inválido'
    }),
    password: zod.string('Contraseña requerida')
    .min(6, {
        error:'La contraseña debe tener al menos 6 caracteres'
    })
});

export const loginSchema = zod.object({
    email: zod.email({
        error:(email)=>email.input===undefined
        ?'Correo electrónico requerido'
        :'Correo electrónico inválido'
    }),
    password: zod.string('Contraseña requerida')
    .min(6, {
        error:'La contraseña debe tener al menos 6 caracteres'
    })
});

const usernameRule = zod.string('Nombre de usuario requerido')
    .trim()
    .min(5, { error: 'El nombre de usuario debe tener al menos 5 caracteres' })
    .max(20, { error: 'El nombre de usuario no puede tener más de 20 caracteres' })
    .regex(/^[a-zA-Z0-9_]+$/, { error: 'El nombre de usuario solo puede contener letras, números y guion bajo' });

export const updateProfileSchema = zod.object({
    username: usernameRule
});

export const changePasswordSchema = zod.object({
    currentPassword: zod.string('Contraseña actual requerida')
        .min(1, { error: 'Contraseña actual requerida' }),
    newPassword: zod.string('Nueva contraseña requerida')
        .min(6, { error: 'La nueva contraseña debe tener al menos 6 caracteres' })
        .max(20, { error: 'La nueva contraseña no puede tener más de 20 caracteres' }),
    confirm: zod.string('Confirma la nueva contraseña')
})
    .refine((data) => data.newPassword === data.confirm, {
        error: 'Las contraseñas no coinciden',
        path: ['confirm']
    })
    .refine((data) => data.newPassword !== data.currentPassword, {
        error: 'La nueva contraseña debe ser diferente a la actual',
        path: ['newPassword']
    });
