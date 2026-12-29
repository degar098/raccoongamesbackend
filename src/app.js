import express from "express";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { sanitizeMongoInput } from "express-v5-mongo-sanitize";

import authRoutes from "./routes/auth.routes.js";
import productRoutes from "./routes/product.routes.js";
import orderRoutes from "./routes/order.routes.js";
import { TRUST_PROXY } from "./config.js";

const app = express();

// En Render cada petición pasa por varios proxies. Sin esto todos los visitantes comparten IP y
// también el límite de peticiones. No usar true: Express tomaría la primera IP de
// X-Forwarded-For, y esa la puede inventar cualquiera.
app.set('trust proxy', TRUST_PROXY);

app.use(helmet({
    strictTransportSecurity: {
        maxAge: 31536000,
        includeSubDomains: true
    },
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            objectSrc: ["'none'"],
            baseUri: ["'self'"],
            frameAncestors: ["'none'"],
        },
    },
    frameguard: { action: 'deny' },
    noSniff: true,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));

app.use((req, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(),microphone=(),geolocation=()');
    next();
});

app.use(morgan("dev"));
app.use(express.json());
app.use(sanitizeMongoInput); 
app.use(cookieParser());

app.use(cors({
    origin: [process.env.BASE_URL_FRONTEND || 'http://localhost:5173'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type'],
    credentials: true,
}));
app.use(express.urlencoded({ extended: false }));

const scanLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: Number(process.env.RATE_LIMIT_MAX) || 100,
    message: { message: ['Demasiadas peticiones, intente más tarde'] },
    standardHeaders: true,
    legacyHeaders: false,
});
app.use(scanLimiter);

app.use("/api", authRoutes);
app.use("/api", productRoutes);
app.use("/api", orderRoutes);

app.get('/', (req, res) => {
  res.json({
    message: 'Bienvenido al API Rest de Productos',
    version: '1.0.0',
    rutasDisponibles: [
      { endpoint: '/api/register', method: 'POST', description: 'Registrar un nuevo usuario' },
      { endpoint: '/api/login', method: 'POST', description: 'Iniciar sesión' },
      { endpoint: '/', method: 'GET', description: 'Ruta inicial de la aplicación' }
    ]
  })
}); //Fin de app.get /

app.get('/health', (req, res) => {
  res.status(200)
    .json({
      status: 'OK',
      message: 'Productos API se está ejecutando correctamente'
    })
})

app.use((req, res) => {
  res.status(404)
    .json({
      succes: false,
      message: 'Ruta no encontrada'
    })
}); //Fin de app.use 404

export default app;
