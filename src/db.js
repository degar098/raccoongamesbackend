import mongoose from "mongoose";

export const connectDB = async () => {
    const url = process.env.MONGODB_URL || 'mongodb://127.0.0.1/raccongames';
    try {
        await mongoose.connect(url);
        console.log('Base de datos conectada ');
    } catch (error) {
        console.log("Error al conectarse a la BD");
        console.error(error);
    }
}
