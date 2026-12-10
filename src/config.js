import dotenv from 'dotenv';
dotenv.config();

export const TOKEN_SECRET = process.env.TOKEN_SECRET;
if (!TOKEN_SECRET) {
    throw new Error('Falta la variable TOKEN_SECRET en el archivo .env');
}

export const cookieOptions = () => (
    process.env.ENVIRONMENT === 'local'
        ? { sameSite: 'lax', httpOnly: true }
        : { sameSite: 'none', secure: true, httpOnly: true }
);
