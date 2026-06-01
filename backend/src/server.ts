import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import bcrypt from 'bcryptjs';
import swaggerUi from 'swagger-ui-express';

import prisma from './db/prisma';
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import taskRoutes from './routes/task.routes';
import notificationRoutes from './routes/notification.routes';
import { errorHandler } from './middleware/error.middleware';
import { wsService } from './services/websocket.service';
import { startDeadlineScheduler } from './services/deadline.service';

import swaggerDocument from './swagger.json';

dotenv.config();

const app = express();
const server = http.createServer(app);

// CORS configuration - allow Next.js client on port 3000
const corsOptions = {
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded static files
const uploadsPath = path.resolve(__dirname, '../../uploads');
app.use('/uploads', express.static(uploadsPath));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/notifications', notificationRoutes);

// Swagger Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Welcome route
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to the Task Management System API. Access docs at /api-docs' });
});

// Error handling middleware
app.use(errorHandler);

// Initialize WebSockets
wsService.init(server);

// Database seed helper
const seedAdmin = async () => {
  try {
    const userCount = await prisma.user.count();
    if (userCount === 0) {
      console.log('[Seed] Database is empty. Creating initial administrator account...');
      const adminEmail = 'admin@tms.com';
      const adminPassword = 'AdminPassword1!';
      
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(adminPassword, salt);
      
      await prisma.user.create({
        data: {
          name: 'System Administrator',
          email: adminEmail,
          passwordHash,
          role: 'Admin',
          isActive: true,
          mustResetPassword: false // Allow direct login for first testing
        }
      });
      
      console.log(`[Seed] Administrator account created:`);
      console.log(`       Email: ${adminEmail}`);
      console.log(`       Password: ${adminPassword}`);
    } else {
      console.log('[Seed] Database already contains records. Skipping seed.');
    }
  } catch (error) {
    console.error('[Seed] Error seeding administrator:', error);
  }
};

const PORT = process.env.PORT || 5000;

server.listen(PORT, async () => {
  console.log(`[Server] Express API server listening on port ${PORT}`);
  console.log(`[Server] Swagger documentation available at http://localhost:${PORT}/api-docs`);
  await seedAdmin();
  startDeadlineScheduler();
});

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('[Server] SIGTERM received. Shutting down gracefully.');
  server.close(async () => {
    await prisma.$disconnect();
    console.log('[Server] Process terminated.');
  });
});
