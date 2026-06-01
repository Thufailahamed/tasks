import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../db/prisma';
import { AppError } from '../middleware/error.middleware';
import { AuthRequest } from '../middleware/auth.middleware';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey_tms_2026';
const JWT_EXPIRES_IN = '24h';

// Password policy regex: minimum 8 characters, at least one letter, one number, and one special character
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]{8,}$/;

export const login = async (req: Request, res: Response, next: NextFunction) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return next(new AppError(400, 'Bad Request', 'Email and password are required'));
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() }
    });

    if (!user) {
      return next(new AppError(401, 'Unauthorized', 'Invalid email or password'));
    }

    if (!user.isActive) {
      return next(new AppError(403, 'Forbidden', 'Account has been deactivated. Please contact an administrator.'));
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return next(new AppError(401, 'Unauthorized', 'Invalid email or password'));
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.status(200).json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustResetPassword: user.mustResetPassword
      }
    });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { newPassword } = req.body;

  if (!newPassword) {
    return next(new AppError(400, 'Bad Request', 'New password is required'));
  }

  if (!PASSWORD_REGEX.test(newPassword)) {
    return next(
      new AppError(
        400,
        'Bad Request',
        'Password does not meet complexity requirements. It must be at least 8 characters long and contain letters, numbers, and special characters.'
      )
    );
  }

  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(new AppError(401, 'Unauthorized', 'User context not found'));
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        mustResetPassword: false
      }
    });

    res.status(200).json({
      message: 'Password reset successfully. You now have full access to the system.'
    });
  } catch (error) {
    next(error);
  }
};

export const me = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(new AppError(401, 'Unauthorized', 'User context not found'));
    }

    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return next(new AppError(404, 'Not Found', 'User not found'));
    }

    res.status(200).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustResetPassword: user.mustResetPassword,
        isActive: user.isActive
      }
    });
  } catch (error) {
    next(error);
  }
};
