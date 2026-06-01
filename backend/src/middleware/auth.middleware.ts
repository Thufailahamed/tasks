import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './error.middleware';
import prisma from '../db/prisma';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey_tms_2026';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    name: string;
    email: string;
    role: string;
    mustResetPassword: boolean;
  };
}

export const authenticateJWT = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError(401, 'Unauthorized', 'Authorization token missing or invalid format'));
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      id: number;
      email: string;
      role: string;
    };

    // Fetch user from DB to verify status and mustResetPassword status
    const user = await prisma.user.findUnique({
      where: { id: decoded.id }
    });

    if (!user) {
      return next(new AppError(401, 'Unauthorized', 'User not found'));
    }

    if (!user.isActive) {
      return next(new AppError(403, 'Forbidden', 'Your account has been deactivated'));
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      mustResetPassword: user.mustResetPassword
    };

    // If password reset is mandatory, only allow calls to the reset password API route
    if (user.mustResetPassword && req.path !== '/reset-password' && req.path !== '/me') {
      return next(new AppError(403, 'Forbidden', 'Password reset is required on first login'));
    }

    next();
  } catch (error) {
    return next(new AppError(401, 'Unauthorized', 'Token is expired or invalid'));
  }
};

export const requireRole = (roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError(401, 'Unauthorized', 'User context missing'));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, 'Forbidden', `Access denied: requires one of the roles [${roles.join(', ')}]`));
    }

    next();
  };
};

export const requireAdmin = requireRole(['Admin']);
export const requireProjectManager = requireRole(['Admin', 'ProjectManager']);
