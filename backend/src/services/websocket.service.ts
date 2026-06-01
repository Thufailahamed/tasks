import { Server } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';
import url from 'url';
import prisma from '../db/prisma';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey_tms_2026';

interface AuthenticatedWebSocket extends WebSocket {
  userId?: number;
  userRole?: string;
  isAlive?: boolean;
}

class WebSocketService {
  private wss: WebSocketServer | null = null;
  private connections: Map<number, AuthenticatedWebSocket> = new Map();

  public init(server: Server) {
    this.wss = new WebSocketServer({ noServer: true });

    server.on('upgrade', (request, socket, head) => {
      const parsedUrl = url.parse(request.url || '', true);
      const token = parsedUrl.query.token as string;

      if (!token) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
      }

      try {
        const decoded = jwt.verify(token, JWT_SECRET) as { id: number; role: string };
        
        this.wss?.handleUpgrade(request, socket, head, (ws) => {
          const authWs = ws as AuthenticatedWebSocket;
          authWs.userId = decoded.id;
          authWs.userRole = decoded.role;
          authWs.isAlive = true;
          this.wss?.emit('connection', authWs, request);
        });
      } catch (err) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
      }
    });

    this.wss.on('connection', (ws: AuthenticatedWebSocket) => {
      if (!ws.userId) return;
      
      this.connections.set(ws.userId, ws);
      console.log(`[WS] User ${ws.userId} connected. Total active connections: ${this.connections.size}`);

      // Handle heartbeat (ping-pong)
      ws.on('pong', () => {
        ws.isAlive = true;
      });

      // Send pending notifications (offline delivery)
      this.deliverOfflineNotifications(ws.userId);

      ws.on('close', () => {
        if (ws.userId) {
          this.connections.delete(ws.userId);
          console.log(`[WS] User ${ws.userId} disconnected. Total active connections: ${this.connections.size}`);
        }
      });

      ws.on('error', (error) => {
        console.error(`[WS] Error on user ${ws.userId} socket:`, error);
      });
    });

    // Start heartbeat interval (every 30 seconds)
    const interval = setInterval(() => {
      this.wss?.clients.forEach((wsClient) => {
        const ws = wsClient as AuthenticatedWebSocket;
        if (ws.isAlive === false) {
          ws.terminate();
          if (ws.userId) this.connections.delete(ws.userId);
          return;
        }
        ws.isAlive = false;
        ws.ping();
      });
    }, 30000);

    this.wss.on('close', () => {
      clearInterval(interval);
    });
  }

  // Fetch from DB and send notifications the user missed while offline
  private async deliverOfflineNotifications(userId: number) {
    try {
      const offlineNotifications = await prisma.notification.findMany({
        where: { userId, read: false },
        orderBy: { createdAt: 'asc' }
      });

      if (offlineNotifications.length > 0) {
        console.log(`[WS] Delivering ${offlineNotifications.length} offline notifications to User ${userId}`);
        this.sendToUser(userId, {
          event: 'offline_notifications',
          data: offlineNotifications
        });
      }
    } catch (error) {
      console.error(`[WS] Failed to deliver offline notifications for user ${userId}:`, error);
    }
  }

  // Send a direct message to a user if online
  public sendToUser(userId: number, payload: { event: string; data: any }): boolean {
    const ws = this.connections.get(userId);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }

  // Create notification in DB and push to user (handles offline buffering automatically)
  public async createAndSendNotification(
    userId: number,
    message: string,
    type: 'TaskAssignment' | 'StatusChange' | 'Comment' | 'Deadline' | 'AdminUpdate'
  ) {
    try {
      // 1. Create notification in DB
      const dbNotification = await prisma.notification.create({
        data: {
          userId,
          message,
          type,
          read: false
        }
      });

      // 2. Attempt real-time delivery
      const delivered = this.sendToUser(userId, {
        event: 'notification',
        data: dbNotification
      });

      if (delivered) {
        console.log(`[WS] Real-time notification delivered to User ${userId}`);
      } else {
        console.log(`[WS] User ${userId} is offline. Notification saved for reconnection.`);
      }

      return dbNotification;
    } catch (error) {
      console.error(`[WS] Error creating/sending notification:`, error);
    }
  }

  // Broadcast to all clients (e.g. task boards updates)
  public broadcast(payload: { event: string; data: any }) {
    const messageStr = JSON.stringify(payload);
    this.connections.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(messageStr);
      }
    });
  }

  // Broadcast to specific roles (e.g. Admin updates)
  public broadcastToRole(role: string, payload: { event: string; data: any }) {
    const messageStr = JSON.stringify(payload);
    this.connections.forEach((ws) => {
      if (ws.userRole === role && ws.readyState === WebSocket.OPEN) {
        ws.send(messageStr);
      }
    });
  }
}

export const wsService = new WebSocketService();
