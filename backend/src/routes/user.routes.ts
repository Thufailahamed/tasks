import { Router } from 'express';
import { createUser, getUsers, updateUser } from '../controllers/user.controller';
import { authenticateJWT, requireAdmin, requireProjectManager } from '../middleware/auth.middleware';

const router = Router();

// Apply auth middleware to all user routes
router.use(authenticateJWT);

// Admin & PM can read user list (PMs need it for assigning tasks)
router.get('/', requireProjectManager, getUsers);

// Admin only actions
router.post('/', requireAdmin, createUser);
router.put('/:id', requireAdmin, updateUser);

export default router;
