import dotenv from 'dotenv';
dotenv.config();

export const TOKEN_SECRET = process.env.TOKEN_SECRET;
if (!TOKEN_SECRET) {
    throw new Error('Falta la variable TOKEN_SECRET en el archivo .env');
}

// Cuántos proxies hay entre el visitante y el servidor
const proxiesPorDefecto = process.env.ENVIRONMENT === 'local' ? 0 : 3;
export const TRUST_PROXY = Number(process.env.TRUST_PROXY || proxiesPorDefecto);
if (!Number.isInteger(TRUST_PROXY) || TRUST_PROXY < 0) {
    throw new Error('TRUST_PROXY debe ser un número entero, por ejemplo 3');
}

export const cookieOptions = () => (
    process.env.ENVIRONMENT === 'local'
        ? { sameSite: 'lax', httpOnly: true }
        : { sameSite: 'none', secure: true, httpOnly: true }
);
