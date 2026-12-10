import {Router} from 'express';
import { login, register, profile, logout, verifyToken, updateProfile, changePassword } from '../controllers/auth.controller.js';
import { authRequired } from '../middlewares/validateToken.js';
import { loginSchema, registerSchema, updateProfileSchema, changePasswordSchema } from '../schemas/auth.schemas.js';
import { validateSchema } from '../middlewares/validateSchema.js';

const router = Router();

router.get('/verify', verifyToken);
router.post('/register', validateSchema(registerSchema), register);
router.post('/login', validateSchema(loginSchema), login);
router.get('/profile',authRequired,profile);
router.put('/profile', authRequired, validateSchema(updateProfileSchema), updateProfile);
router.put('/profile/password', authRequired, validateSchema(changePasswordSchema), changePassword);
router.post('/logout',authRequired,logout);

export default router;