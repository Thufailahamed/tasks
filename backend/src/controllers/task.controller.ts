import { Request, Response, NextFunction } from 'express';
import prisma from '../db/prisma';
import { AppError } from '../middleware/error.middleware';
import { AuthRequest } from '../middleware/auth.middleware';
import { wsService } from '../services/websocket.service';
import path from 'path';

// Valid priorities and statuses
const VALID_PRIORITIES = ['Low', 'Medium', 'High'];
const VALID_STATUSES = ['ToDo', 'InProgress', 'Completed'];

async function getTaskForAccess(taskId: number) {
  return prisma.task.findUnique({ where: { id: taskId } });
}

function assertCanViewTask(
  task: { assigneeId: number | null; creatorId: number },
  user: NonNullable<AuthRequest['user']>
) {
  if (user.role === 'Collaborator' && task.assigneeId !== user.id) {
    throw new AppError(403, 'Forbidden', 'Access denied: You are not assigned to this task');
  }
}

function assertCanEditTaskContent(
  task: { assigneeId: number | null; creatorId: number },
  user: NonNullable<AuthRequest['user']>
) {
  assertCanViewTask(task, user);
  const isPMOrAdmin = user.role === 'Admin' || user.role === 'ProjectManager';
  if (!isPMOrAdmin && task.assigneeId !== user.id) {
    throw new AppError(403, 'Forbidden', 'Access denied');
  }
}

async function syncParentTaskStatusFromSubtasks(taskId: number) {
  const subtasks = await prisma.subtask.findMany({ where: { taskId } });
  if (subtasks.length === 0) return;

  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return;

  const allDone = subtasks.every((s) => s.completed);
  const anyDone = subtasks.some((s) => s.completed);
  let newStatus = task.status;

  if (allDone) {
    newStatus = 'Completed';
  } else if (task.status === 'Completed') {
    newStatus = 'InProgress';
  } else if (anyDone && task.status === 'ToDo') {
    newStatus = 'InProgress';
  }

  if (newStatus !== task.status) {
    await prisma.task.update({
      where: { id: taskId },
      data: { status: newStatus },
    });
  }
}

export const createTask = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { title, description, dueDate, priority, assigneeId } = req.body;
  const creatorId = req.user?.id;

  if (!creatorId) {
    return next(new AppError(401, 'Unauthorized', 'Creator context missing'));
  }

  if (!title) {
    return next(new AppError(400, 'Bad Request', 'Task title is mandatory'));
  }

  const taskPriority = priority || 'Medium';
  if (!VALID_PRIORITIES.includes(taskPriority)) {
    return next(new AppError(400, 'Bad Request', `Priority must be one of: ${VALID_PRIORITIES.join(', ')}`));
  }

  // Validate due date (must not be in the past)
  if (dueDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const parsedDueDate = new Date(dueDate);
    
    if (isNaN(parsedDueDate.getTime())) {
      return next(new AppError(400, 'Bad Request', 'Invalid due date format'));
    }

    if (parsedDueDate < today) {
      return next(new AppError(400, 'Bad Request', 'Due date cannot be in the past'));
    }
  }

  try {
    // Validate assignee if provided
    let assignedUserId: number | null = null;
    if (assigneeId) {
      assignedUserId = parseInt(assigneeId, 10);
      if (isNaN(assignedUserId)) {
        return next(new AppError(400, 'Bad Request', 'Invalid assignee ID'));
      }

      const assigneeUser = await prisma.user.findUnique({
        where: { id: assignedUserId }
      });

      if (!assigneeUser) {
        return next(new AppError(400, 'Bad Request', 'Assigned user does not exist'));
      }
    }

    const task = await prisma.task.create({
      data: {
        title: title.trim(),
        description: description ? description.trim() : null,
        dueDate: dueDate ? new Date(dueDate) : null,
        priority: taskPriority,
        status: 'ToDo',
        creatorId,
        assigneeId: assignedUserId
      },
      include: {
        creator: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, email: true } }
      }
    });

    // Notify assignee
    if (assignedUserId) {
      const creatorName = req.user?.email || 'A Project Manager';
      await wsService.createAndSendNotification(
        assignedUserId,
        `You have been assigned to task: "${task.title}" by ${creatorName}`,
        'TaskAssignment'
      );
    }

    // Broadcast update to boards
    wsService.broadcast({
      event: 'task_created',
      data: task
    });

    res.status(201).json({
      message: 'Task created successfully',
      task
    });
  } catch (error) {
    next(error);
  }
};

export const getTasks = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { status, priority, assigneeId, search, sortBy, sortOrder } = req.query;
  const user = req.user;

  if (!user) {
    return next(new AppError(401, 'Unauthorized', 'User context missing'));
  }

  try {
    const whereClause: any = {};

    // Enforce Collaborator restriction: can only view assigned tasks
    if (user.role === 'Collaborator') {
      whereClause.assigneeId = user.id;
    } else if (assigneeId) {
      const assignId = parseInt(String(assigneeId), 10);
      if (!isNaN(assignId)) {
        whereClause.assigneeId = assignId;
      }
    }

    if (status && VALID_STATUSES.includes(String(status))) {
      whereClause.status = String(status);
    }

    if (priority && VALID_PRIORITIES.includes(String(priority))) {
      whereClause.priority = String(priority);
    }

    if (search) {
      const searchStr = String(search).trim();
      whereClause.OR = [
        { title: { contains: searchStr } },
        { description: { contains: searchStr } }
      ];
    }

    const orderField = sortBy === 'dueDate' ? 'dueDate' : 'createdAt';
    const orderDirection = sortOrder === 'asc' ? 'asc' : 'desc';

    const tasks = await prisma.task.findMany({
      where: whereClause,
      include: {
        creator: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, email: true } },
        subtasks: { select: { id: true, completed: true } },
        _count: { select: { comments: true, attachments: true, subtasks: true } },
      },
      orderBy: { [orderField]: orderDirection }
    });

    res.status(200).json(tasks);
  } catch (error) {
    next(error);
  }
};

export const getTaskById = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const user = req.user;

  const taskId = parseInt(id, 10);
  if (isNaN(taskId)) {
    return next(new AppError(400, 'Bad Request', 'Invalid task ID'));
  }

  try {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        creator: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, email: true } },
        comments: {
          include: {
            user: { select: { id: true, name: true, email: true } }
          },
          orderBy: { createdAt: 'asc' }
        },
        attachments: {
          include: {
            user: { select: { id: true, name: true, email: true } }
          }
        },
        subtasks: {
          orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }]
        }
      }
    });

    if (!task) {
      return next(new AppError(404, 'Not Found', 'Task not found'));
    }

    if (user) {
      try {
        assertCanViewTask(task, user);
      } catch (err) {
        return next(err);
      }
    }

    res.status(200).json(task);
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const user = req.user;
  const { title, description, dueDate, priority, status, assigneeId } = req.body;

  const taskId = parseInt(id, 10);
  if (isNaN(taskId)) {
    return next(new AppError(400, 'Bad Request', 'Invalid task ID'));
  }

  if (!user) {
    return next(new AppError(401, 'Unauthorized', 'User context missing'));
  }

  try {
    const task = await prisma.task.findUnique({
      where: { id: taskId }
    });

    if (!task) {
      return next(new AppError(404, 'Not Found', 'Task not found'));
    }

    const isPMOrAdmin = user.role === 'Admin' || user.role === 'ProjectManager';

    // Collaborators can only update status of their assigned tasks
    if (!isPMOrAdmin) {
      if (task.assigneeId !== user.id) {
        return next(new AppError(403, 'Forbidden', 'Access denied: You are not assigned to this task'));
      }

      // Check if trying to edit restricted fields
      if (title !== undefined || description !== undefined || dueDate !== undefined || priority !== undefined || assigneeId !== undefined) {
        return next(new AppError(403, 'Forbidden', 'Access denied: Collaborators can only update task status'));
      }
    }

    const updateData: any = {};

    if (status !== undefined) {
      if (!VALID_STATUSES.includes(status)) {
        return next(new AppError(400, 'Bad Request', `Invalid status. Must be: ${VALID_STATUSES.join(', ')}`));
      }
      updateData.status = status;
    }

    // Fields only PM or Admin can update
    if (isPMOrAdmin) {
      if (title !== undefined) {
        if (!title.trim()) {
          return next(new AppError(400, 'Bad Request', 'Task title cannot be empty'));
        }
        updateData.title = title.trim();
      }

      if (description !== undefined) {
        updateData.description = description ? description.trim() : null;
      }

      if (priority !== undefined) {
        if (!VALID_PRIORITIES.includes(priority)) {
          return next(new AppError(400, 'Bad Request', 'Invalid priority level'));
        }
        updateData.priority = priority;
      }

      if (dueDate !== undefined) {
        if (dueDate === null) {
          updateData.dueDate = null;
        } else {
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const parsedDueDate = new Date(dueDate);
          
          if (isNaN(parsedDueDate.getTime())) {
            return next(new AppError(400, 'Bad Request', 'Invalid due date format'));
          }

          if (parsedDueDate < today) {
            return next(new AppError(400, 'Bad Request', 'Due date cannot be in the past'));
          }
          updateData.dueDate = parsedDueDate;
        }
      }

      if (assigneeId !== undefined) {
        if (assigneeId === null) {
          updateData.assigneeId = null;
        } else {
          const assignedUserId = parseInt(assigneeId, 10);
          if (isNaN(assignedUserId)) {
            return next(new AppError(400, 'Bad Request', 'Invalid assignee ID'));
          }
          const assigneeUser = await prisma.user.findUnique({
            where: { id: assignedUserId }
          });
          if (!assigneeUser) {
            return next(new AppError(400, 'Bad Request', 'Assignee user does not exist'));
          }
          updateData.assigneeId = assignedUserId;
        }
      }
    }

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: updateData,
      include: {
        creator: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, email: true } }
      }
    });

    // 1. Notify Assignee of changes
    if (updatedTask.assigneeId && updatedTask.assigneeId !== user.id) {
      if (assigneeId !== undefined && task.assigneeId !== updatedTask.assigneeId) {
        // Assignment changed
        await wsService.createAndSendNotification(
          updatedTask.assigneeId,
          `You have been assigned to task: "${updatedTask.title}"`,
          'TaskAssignment'
        );
      } else if (status !== undefined && task.status !== updatedTask.status) {
        // Status changed
        await wsService.createAndSendNotification(
          updatedTask.assigneeId,
          `Task "${updatedTask.title}" status updated to "${updatedTask.status}" by ${user.name}`,
          'StatusChange'
        );
      }
    }

    // 2. Notify Creator of status changes if updated by someone else
    if (updatedTask.creatorId !== user.id && status !== undefined && task.status !== updatedTask.status) {
      await wsService.createAndSendNotification(
        updatedTask.creatorId,
        `Task "${updatedTask.title}" status updated to "${updatedTask.status}" by ${user.name}`,
        'StatusChange'
      );
    }

    // Broadcast to boards
    wsService.broadcast({
      event: 'task_updated',
      data: updatedTask
    });

    res.status(200).json({
      message: 'Task updated successfully',
      task: updatedTask
    });
  } catch (error) {
    next(error);
  }
};

export const deleteTask = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { id } = req.params;

  const taskId = parseInt(id, 10);
  if (isNaN(taskId)) {
    return next(new AppError(400, 'Bad Request', 'Invalid task ID'));
  }

  try {
    const task = await prisma.task.findUnique({
      where: { id: taskId }
    });

    if (!task) {
      return next(new AppError(404, 'Not Found', 'Task not found'));
    }

    await prisma.task.delete({
      where: { id: taskId }
    });

    // Notify assignee if deleted
    if (task.assigneeId) {
      await wsService.createAndSendNotification(
        task.assigneeId,
        `Task "${task.title}" has been deleted by an administrator/manager`,
        'AdminUpdate'
      );
    }

    // Broadcast deletion
    wsService.broadcast({
      event: 'task_deleted',
      data: { id: taskId }
    });

    res.status(200).json({
      message: 'Task deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const addComment = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const { content } = req.body;
  const userId = req.user?.id;

  const taskId = parseInt(id, 10);
  if (isNaN(taskId)) {
    return next(new AppError(400, 'Bad Request', 'Invalid task ID'));
  }

  if (!userId) {
    return next(new AppError(401, 'Unauthorized', 'User context missing'));
  }

  if (!content || !content.trim()) {
    return next(new AppError(400, 'Bad Request', 'Comment content cannot be empty'));
  }

  try {
    const task = await prisma.task.findUnique({
      where: { id: taskId }
    });

    if (!task) {
      return next(new AppError(404, 'Not Found', 'Task not found'));
    }

    // Security: Collaborator must be the assignee or creator
    if (req.user?.role === 'Collaborator' && task.assigneeId !== userId && task.creatorId !== userId) {
      return next(new AppError(403, 'Forbidden', 'Access denied: You are not authorized to comment on this task'));
    }

    const comment = await prisma.comment.create({
      data: {
        taskId,
        userId,
        content: content.trim()
      },
      include: {
        user: { select: { id: true, name: true, email: true } }
      }
    });

    // Notify other parties
    const notifierName = req.user?.email || 'A user';
    if (task.assigneeId && task.assigneeId !== userId) {
      await wsService.createAndSendNotification(
        task.assigneeId,
        `New comment on "${task.title}" by ${notifierName}`,
        'Comment'
      );
    }
    if (task.creatorId !== userId) {
      await wsService.createAndSendNotification(
        task.creatorId,
        `New comment on "${task.title}" by ${notifierName}`,
        'Comment'
      );
    }

    // Broadcast new comment
    wsService.broadcast({
      event: 'comment_created',
      data: { taskId, comment }
    });

    res.status(201).json({
      message: 'Comment added successfully',
      comment
    });
  } catch (error) {
    next(error);
  }
};

export const addAttachment = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const userId = req.user?.id;
  const file = req.file;

  const taskId = parseInt(id, 10);
  if (isNaN(taskId)) {
    return next(new AppError(400, 'Bad Request', 'Invalid task ID'));
  }

  if (!userId) {
    return next(new AppError(401, 'Unauthorized', 'User context missing'));
  }

  if (!file) {
    return next(new AppError(400, 'Bad Request', 'No file was uploaded'));
  }

  try {
    const task = await prisma.task.findUnique({
      where: { id: taskId }
    });

    if (!task) {
      return next(new AppError(404, 'Not Found', 'Task not found'));
    }

    // Security: Collaborator must be assignee or creator
    if (req.user?.role === 'Collaborator' && task.assigneeId !== userId && task.creatorId !== userId) {
      return next(new AppError(403, 'Forbidden', 'Access denied: You are not authorized to upload files to this task'));
    }

    // We store relative path from backend root, serving statically via express
    const relativePath = `/uploads/${file.filename}`;

    const attachment = await prisma.attachment.create({
      data: {
        taskId,
        userId,
        filename: file.originalname,
        filepath: relativePath,
        filetype: file.mimetype
      },
      include: {
        user: { select: { id: true, name: true, email: true } }
      }
    });

    // Notify other parties
    const notifierName = req.user?.email || 'A user';
    if (task.assigneeId && task.assigneeId !== userId) {
      await wsService.createAndSendNotification(
        task.assigneeId,
        `New attachment uploaded on "${task.title}" by ${notifierName}`,
        'Comment' // Using comment bucket for files alerts
      );
    }
    if (task.creatorId !== userId) {
      await wsService.createAndSendNotification(
        task.creatorId,
        `New attachment uploaded on "${task.title}" by ${notifierName}`,
        'Comment'
      );
    }

    // Broadcast attachment added
    wsService.broadcast({
      event: 'attachment_created',
      data: { taskId, attachment }
    });

    res.status(201).json({
      message: 'Attachment uploaded successfully',
      attachment
    });
  } catch (error) {
    next(error);
  }
};

export const createSubtask = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const taskId = parseInt(req.params.id, 10);
  const { title } = req.body;
  const user = req.user;

  if (isNaN(taskId)) {
    return next(new AppError(400, 'Bad Request', 'Invalid task ID'));
  }
  if (!user) {
    return next(new AppError(401, 'Unauthorized', 'User context missing'));
  }
  if (!title || !String(title).trim()) {
    return next(new AppError(400, 'Bad Request', 'Subtask title is required'));
  }

  try {
    const task = await getTaskForAccess(taskId);
    if (!task) {
      return next(new AppError(404, 'Not Found', 'Task not found'));
    }
    assertCanEditTaskContent(task, user);

    const maxOrder = await prisma.subtask.aggregate({
      where: { taskId },
      _max: { sortOrder: true },
    });

    const subtask = await prisma.subtask.create({
      data: {
        taskId,
        title: String(title).trim(),
        sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
      },
    });

    wsService.broadcast({ event: 'task_updated', data: { id: taskId } });

    res.status(201).json({ message: 'Subtask created', subtask });
  } catch (error) {
    if (error instanceof AppError) return next(error);
    next(error);
  }
};

export const updateSubtask = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const taskId = parseInt(req.params.id, 10);
  const subtaskId = parseInt(req.params.subtaskId, 10);
  const { title, completed } = req.body;
  const user = req.user;

  if (isNaN(taskId) || isNaN(subtaskId)) {
    return next(new AppError(400, 'Bad Request', 'Invalid ID'));
  }
  if (!user) {
    return next(new AppError(401, 'Unauthorized', 'User context missing'));
  }

  try {
    const task = await getTaskForAccess(taskId);
    if (!task) {
      return next(new AppError(404, 'Not Found', 'Task not found'));
    }
    assertCanEditTaskContent(task, user);

    const existing = await prisma.subtask.findFirst({
      where: { id: subtaskId, taskId },
    });
    if (!existing) {
      return next(new AppError(404, 'Not Found', 'Subtask not found'));
    }

    const updateData: { title?: string; completed?: boolean } = {};
    if (title !== undefined) {
      if (!String(title).trim()) {
        return next(new AppError(400, 'Bad Request', 'Subtask title cannot be empty'));
      }
      updateData.title = String(title).trim();
    }
    if (completed !== undefined) {
      updateData.completed = Boolean(completed);
    }

    const subtask = await prisma.subtask.update({
      where: { id: subtaskId },
      data: updateData,
    });

    await syncParentTaskStatusFromSubtasks(taskId);

    wsService.broadcast({ event: 'task_updated', data: { id: taskId } });

    res.status(200).json({ message: 'Subtask updated', subtask });
  } catch (error) {
    if (error instanceof AppError) return next(error);
    next(error);
  }
};

export const deleteSubtask = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const taskId = parseInt(req.params.id, 10);
  const subtaskId = parseInt(req.params.subtaskId, 10);
  const user = req.user;

  if (isNaN(taskId) || isNaN(subtaskId)) {
    return next(new AppError(400, 'Bad Request', 'Invalid ID'));
  }
  if (!user) {
    return next(new AppError(401, 'Unauthorized', 'User context missing'));
  }

  try {
    const task = await getTaskForAccess(taskId);
    if (!task) {
      return next(new AppError(404, 'Not Found', 'Task not found'));
    }
    assertCanEditTaskContent(task, user);

    const existing = await prisma.subtask.findFirst({
      where: { id: subtaskId, taskId },
    });
    if (!existing) {
      return next(new AppError(404, 'Not Found', 'Subtask not found'));
    }

    await prisma.subtask.delete({ where: { id: subtaskId } });
    await syncParentTaskStatusFromSubtasks(taskId);

    wsService.broadcast({ event: 'task_updated', data: { id: taskId } });

    res.status(200).json({ message: 'Subtask deleted' });
  } catch (error) {
    if (error instanceof AppError) return next(error);
    next(error);
  }
};
