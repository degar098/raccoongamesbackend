import User from '../models/user.model.js';
import Role from '../models/roles.models.js';
import Order from '../models/order.model.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createAccessToken } from '../libs/jwt.js';
import { cookieOptions, TOKEN_SECRET } from '../config.js';

// Verifica la cookie de sesión al abrir o recargar el frontend
export const verifyToken = async (req, res) => {
    try {
        const { token } = req.cookies;
        if (!token)
            return res.status(401).json({ message: ['No autorizado'] });

        const payload = jwt.verify(token, TOKEN_SECRET, { algorithms: ['HS256'] });
        const userFound = await User.findById(payload.id).populate('role');
        if (!userFound)
            return res.status(401).json({ message: ['No autorizado'] });
        if (!userFound.role)
            return res.status(401).json({ message: ['No autorizado, error en la cuenta, contacta al administrador'] });

        res.json({
            username: userFound.username,
            email: userFound.email,
            isAdmin: userFound.role.role === process.env.SETUP_ROLE_ADMIN
        });
    } catch (error) {
        // token alterado, vencido o firmado con otro secreto
        return res.status(401).json({ message: ['No autorizado'] });
    }
};

//registro de usuarios
export const register = async (req, res) => {
    try{
        const {username, email, password} = req.body;

        const role = await Role.findOne({ role: process.env.SETUP_ROLE_USER });
        if (!role)
            return res.status(400)
                .json({ message: ['El rol para usuarios no está definido. Ejecuta npm run setup'] });

        const passwordHash = await bcrypt.hash(password, 10);
        const newUser = new User({ 
            username,
            email, 
            password: passwordHash, // Guardamos el password encriptado
            role: role._id
        });

        const userSaved = await newUser.save();
        //cookie de inicio de sesión
        const token = await createAccessToken({id: userSaved._id});
        res.cookie('token', token, cookieOptions());
        res.json({
            username: userSaved.username,
            email: userSaved.email,
            isAdmin: false
        })
    }catch(error){
        // 11000 = el correo ya existe (campo unique)
        if (error.code === 11000) {
            return res.status(400).json({ message: ['El correo electrónico ya está registrado'] });
        }
        console.log(error);
        res.status(500).json({ message: ['Error al registrar el usuario'] });
    }
}

//inicio de sesión
export const login = async (req, res) => {
    try{
        const {email, password} = req.body;
        const userFound = await User.findOne({email: email.toLowerCase()});
        if(!userFound) return res.status(400).json({message: ['Datos de acceso incorrectos']});

        //compara password de usuario con bd
        const isMatch = await bcrypt.compare(password, userFound.password);
        if(!isMatch) return res.status(400).json({message: ['Datos de acceso incorrectos']});

        const role = await Role.findById(userFound.role);
        if (!role)
            return res.status(400)
                .json({ message: ['El rol para el usuario no está definido'] });

        const token = await createAccessToken({id: userFound._id});
        res.cookie('token', token, cookieOptions());
        res.json({
            username: userFound.username,
            email: userFound.email,
            isAdmin: role.role === process.env.SETUP_ROLE_ADMIN
        })
    }catch(error){
        console.log(error);
        res.status(500).json({ message: ['Error al iniciar sesión'] });
    }
}

//perfil de usuario: datos de la cuenta y resumen de sus pedidos
export const profile = async (req, res) => {
    try {
        const userFound = await User.findById(req.user.id);
        if (!userFound) return res.status(404).json({ message: ['Usuario no encontrado'] });

        const role = await Role.findById(userFound.role);
        if (!role)
            return res.status(400)
                .json({ message: ['El rol para el usuario no está definido'] });

        // Resumen de los pedidos del usuario
        const orders = await Order.find({ usuario_id: userFound._id }, 'estatus estado_pago total');
        const pedidos = {
            total: orders.length,
            pendientes: orders.filter((o) => o.estatus === 'pendiente').length,
            enProceso: orders.filter((o) => ['procesando', 'enviado'].includes(o.estatus)).length,
            terminados: orders.filter((o) => ['entregado', 'completado'].includes(o.estatus)).length,
            cancelados: orders.filter((o) => o.estatus === 'cancelado').length,
            totalPagado: Math.round(orders
                .filter((o) => o.estado_pago === 'pagado')
                .reduce((sum, o) => sum + o.total, 0) * 100) / 100,
        };

        return res.json({
            username: userFound.username,
            email: userFound.email,
            role: role.role,
            isAdmin: role.role === process.env.SETUP_ROLE_ADMIN,
            creado: userFound._id.getTimestamp(),
            pedidos
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: ['Error al obtener el perfil'] });
    }
};

//actualizar el nombre de usuario (el correo no se cambia: identifica la cuenta)
export const updateProfile = async (req, res) => {
    try {
        const userUpdated = await User.findByIdAndUpdate(
            req.user.id,
            { username: req.body.username },
            { returnDocument: 'after' }
        ).populate('role');
        if (!userUpdated) return res.status(404).json({ message: ['Usuario no encontrado'] });

        return res.json({
            username: userUpdated.username,
            email: userUpdated.email,
            isAdmin: userUpdated.role?.role === process.env.SETUP_ROLE_ADMIN
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: ['Error al actualizar el perfil'] });
    }
};

//cambiar la contraseña: se pide la contraseña actual
export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const userFound = await User.findById(req.user.id);
        if (!userFound) return res.status(404).json({ message: ['Usuario no encontrado'] });

        const isMatch = await bcrypt.compare(currentPassword, userFound.password);
        if (!isMatch)
            return res.status(400).json({ message: ['La contraseña actual es incorrecta'] });

        userFound.password = await bcrypt.hash(newPassword, 10);
        await userFound.save();

        return res.json({ message: ['Contraseña actualizada correctamente'] });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: ['Error al cambiar la contraseña'] });
    }
};

//función para cerra sesión
export const logout = (req, res) => {
    // la cookie se borra con las mismas opciones con las que se creó
    res.cookie('token', '', {
        ...cookieOptions(),
        expires: new Date(0)
    });
    return res.sendStatus(200);
};
