import User from '../models/user.model.js';
import Role from '../models/roles.models.js';

export const isAdmin = async (req, res, next) => {
    try {
        const userFound = await User.findById(req.user.id);
        if (!userFound) 
            return res.status(401)
                .json({ message: ['No autorizado, usuario no encontrado'] });

        const role = await Role.findById(userFound.role);
        if (!role) 
            return res.status(401)
                .json({ message: ['No autorizado, el rol para el usuario no está definido'] });

        if (role.role !== process.env.SETUP_ROLE_ADMIN)
            return res.status(403)
                .json({ message: ['Acceso restringido a administradores'] });

        next();
    } catch (error) {
        console.log(error);
        return res.status(500)
            .json({ message: ['Error al validar el rol del usuario'] });
    }
};
