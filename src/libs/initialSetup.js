import "dotenv/config"; // carga el .env antes que todo lo demás
import mongoose from "mongoose";
import Role from "../models/roles.models.js";
import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import { connectDB } from '../db.js';

// Crea los roles y el usuario administrador
export const initializeSetup = async () => {
    try {
        await connectDB();

        const roleAdmin = process.env.SETUP_ROLE_ADMIN;
        const roleUser = process.env.SETUP_ROLE_USER;
        if (!roleAdmin || !roleUser) {
            throw new Error('Faltan SETUP_ROLE_ADMIN o SETUP_ROLE_USER en el archivo .env');
        }

        // 1. Crear los roles si todavía no existen
        const countRoles = await Role.estimatedDocumentCount();
        if (countRoles === 0) {
            console.log("Creando roles de usuarios...");
            await Promise.all([
                new Role({ role: roleUser }).save(),
                new Role({ role: roleAdmin }).save()
            ]);
        }

        // 2. Crear el usuario administrador si todavía no existe
        const setupAdminName = process.env.SETUP_ADMIN_USERNAME;
        const setupPwd = process.env.SETUP_ADMIN_PWD;
        const setupEmail = process.env.SETUP_ADMIN_EMAIL;
        if (!setupAdminName || !setupPwd || !setupEmail) {
            throw new Error('Faltan SETUP_ADMIN_USERNAME, SETUP_ADMIN_PWD o SETUP_ADMIN_EMAIL en el archivo .env');
        }

        const userAdmin = await User.findOne({ email: setupEmail.toLowerCase() });
        if (userAdmin == null) {
            console.log("Creando un usuario admin");
            const adminRole = await Role.findOne({ role: roleAdmin });
            const passwordAdmin = await bcrypt.hash(setupPwd, 10);
            const newUserAdmin = new User({
                username: setupAdminName,
                email: setupEmail,
                password: passwordAdmin,
                role: adminRole._id
            });
            await newUserAdmin.save();
            console.log("Roles y admin inicializados...");
        } else {
            console.log("El usuario admin ya existe");
        }

        await mongoose.disconnect();
        process.exit(0);
    } catch (error) {
        console.log(error);
        console.log("Error al inicializar los roles de usuario");
        process.exit(1);
    }
};

initializeSetup();
