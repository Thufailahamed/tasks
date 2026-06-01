import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  addComment,
  addAttachment,
  createSubtask,
  updateSubtask,
  deleteSubtask,
} from '../controllers/task.controller';
import { authenticateJWT, requireProjectManager } from '../middleware/auth.middleware';

const router = Router();

// Ensure local uploads directory exists
const uploadDir = path.resolve(__dirname, '../../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + '-' + file.originalname.replace(/\s+/g, '_'));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Apply auth middleware to all task routes
router.use(authenticateJWT);

// Task CRUD
router.post('/', requireProjectManager, createTask);
router.get('/', getTasks);
router.get('/:id', getTaskById);
router.put('/:id', updateTask);
router.delete('/:id', requireProjectManager, deleteTask);

// Task Comments
router.post('/:id/comments', addComment);

// Task Attachments
router.post('/:id/attachments', upload.single('file'), addAttachment);

// Subtasks
router.post('/:id/subtasks', createSubtask);
router.patch('/:id/subtasks/:subtaskId', updateSubtask);
router.delete('/:id/subtasks/:subtaskId', deleteSubtask);

export default router;
