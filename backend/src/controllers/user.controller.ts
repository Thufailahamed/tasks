import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../db/prisma';
import { AppError } from '../middleware/error.middleware';
import { wsService } from '../services/websocket.service';

const VALID_ROLES = ['Admin', 'ProjectManager', 'Collaborator'];

// Generate temporary password matching policy (at least 8 chars, letter, digit, special symbol)
const generateTemporaryPassword = (): string => {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const digits = '0123456789';
  const symbols = '@$!%*#?&';
  
  let temp = 'Tmp-';
  for (let i = 0; i < 4; i++) {
    temp += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  temp += digits.charAt(Math.floor(Math.random() * digits.length));
  temp += symbols.charAt(Math.floor(Math.random() * symbols.length));
  temp += '1!';
  
  return temp; // e.g. Tmp-aBcD3@1! (11 chars: letters, digits, symbols)
};

export const createUser = async (req: Request, res: Response, next: NextFunction) => {
  const { name, email, role } = req.body;

  if (!name || !email || !role) {
    return next(new AppError(400, 'Bad Request', 'Name, email, and role are required'));
  }

  if (!VALID_ROLES.includes(role)) {
    return next(new AppError(400, 'Bad Request', `Invalid role. Must be one of: ${VALID_ROLES.join(', ')}`));
  }

  // Simple email validator
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return next(new AppError(400, 'Bad Request', 'Invalid email format'));
  }

  try {
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() }
    });

    if (existingUser) {
      return next(new AppError(400, 'Bad Request', 'Email already in use'));
    }

    const tempPassword = generateTemporaryPassword();
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(tempPassword, salt);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.toLowerCase().trim(),
        role,
        passwordHash,
        mustResetPassword: true,
        isActive: true
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        mustResetPassword: true,
        createdAt: true
      }
    });

    // Notify admins about user creation
    wsService.broadcastToRole('Admin', {
      event: 'user_created',
      data: user
    });

    res.status(201).json({
      message: 'User created successfully',
      user,
      temporaryPassword: tempPassword // Returned for local administrative sharing
    });
  } catch (error) {
    next(error);
  }
};

export const getUsers = async (req: Request, res: Response, next: NextFunction) => {
  const { search, role, isActive } = req.query;

  try {
    const whereClause: any = {};

    if (search) {
      const searchStr = String(search).trim();
      whereClause.OR = [
        { name: { contains: searchStr } },
        { email: { contains: searchStr } }
      ];
    }

    if (role && VALID_ROLES.includes(String(role))) {
      whereClause.role = String(role);
    }

    if (isActive !== undefined) {
      whereClause.isActive = String(isActive) === 'true';
    }

    const users = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        mustResetPassword: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' }
    });

    res.status(200).json(users);
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const { name, email, role, isActive } = req.body;

  const userId = parseInt(id, 10);
  if (isNaN(userId)) {
    return next(new AppError(400, 'Bad Request', 'Invalid user ID'));
  }

  try {
    const existingUser = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!existingUser) {
      return next(new AppError(404, 'Not Found', 'User not found'));
    }

    const updateData: any = {};

    if (name) updateData.name = name.trim();
    
    if (email) {
      const emailStr = email.toLowerCase().trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(emailStr)) {
        return next(new AppError(400, 'Bad Request', 'Invalid email format'));
      }

      const emailConflict = await prisma.user.findFirst({
        where: {
          email: emailStr,
          NOT: { id: userId }
        }
      });

      if (emailConflict) {
        return next(new AppError(400, 'Bad Request', 'Email is already in use by another user'));
      }
      updateData.email = emailStr;
    }

    if (role) {
      if (!VALID_ROLES.includes(role)) {
        return next(new AppError(400, 'Bad Request', 'Invalid role'));
      }
      updateData.role = role;
    }

    if (isActive !== undefined) {
      updateData.isActive = Boolean(isActive);
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        mustResetPassword: true,
        createdAt: true
      }
    });

    // Notify user if active state changes (will terminate connection)
    if (isActive === false) {
      wsService.sendToUser(userId, {
        event: 'account_deactivated',
        data: { message: 'Your account has been deactivated.' }
      });
    }

    // Broadcast update
    wsService.broadcast({
      event: 'user_updated',
      data: updatedUser
    });

    res.status(200).json({
      message: 'User updated successfully',
      user: updatedUser
    });
  } catch (error) {
    next(error);
  }
};
