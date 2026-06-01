import { Router } from 'express';
import { login, resetPassword, me } from '../controllers/auth.controller';
import { authenticateJWT } from '../middleware/auth.middleware';

const router = Router();

// Public routes
router.post('/login', login);

// Protected routes (JWT authentication)
router.get('/me', authenticateJWT, me);
router.post('/reset-password', authenticateJWT, resetPassword);

export default router;
