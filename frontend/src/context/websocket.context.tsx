'use client';

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useAuth } from './auth.context';
import { getWebSocketUrl } from '../lib/config';
import { API_URL } from '../lib/config';

export interface DBNotification {
  id: number;
  userId: number;
  message: string;
  type: string;
  read: boolean;
  createdAt: string;
}

interface WebSocketContextType {
  notifications: DBNotification[];
  unreadCount: number;
  taskUpdateTrigger: number; // Increment to force dashboard refetch
  clearNotifications: () => void | Promise<void>;
  markAsRead: (id: number) => void | Promise<void>;
}

const WebSocketContext = createContext<WebSocketContextType | undefined>(undefined);

export const WebSocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();
  const [notifications, setNotifications] = useState<DBNotification[]>([]);
  const [taskUpdateTrigger, setTaskUpdateTrigger] = useState<number>(0);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectDelayRef = useRef<number>(1000); // Start with 1s retry delay

  const unreadCount = notifications.filter((n) => !n.read).length;

  const connect = () => {
    if (!token || !user) return;

    // Close existing connection if any
    if (wsRef.current) {
      wsRef.current.close();
    }

    const wsUrl = getWebSocketUrl(token);
    console.log('[WS Client] Connecting...');
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('[WS Client] Connected successfully');
      reconnectDelayRef.current = 1000; // Reset retry backoff
    };

    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        console.log('[WS Client] Message received:', payload);

        switch (payload.event) {
          case 'offline_notifications':
            const offline: DBNotification[] = payload.data;
            setNotifications((prev) => {
              // Filter out duplicates just in case
              const existingIds = new Set(prev.map(n => n.id));
              const uniqueOffline = offline.filter(n => !existingIds.has(n.id));
              return [...uniqueOffline, ...prev].sort(
                (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
              );
            });
            break;

          case 'notification':
            const newNotif: DBNotification = payload.data;
            setNotifications((prev) => [newNotif, ...prev]);
            break;

          case 'task_created':
          case 'task_updated':
          case 'task_deleted':
          case 'comment_created':
          case 'attachment_created':
            // Trigger board reload
            setTaskUpdateTrigger((prev) => prev + 1);
            break;

          case 'account_deactivated':
            alert('Your account has been deactivated by an administrator.');
            window.location.reload();
            break;

          default:
            console.log('[WS Client] Unknown event:', payload.event);
        }
      } catch (err) {
        console.error('[WS Client] Failed to parse message body:', err);
      }
    };

    ws.onclose = (e) => {
      console.log(`[WS Client] Connection closed: ${e.reason || 'No reason given'}. Attempting reconnect...`);
      wsRef.current = null;
      
      // Exponential backoff reconnect
      if (token && user) {
        if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
        
        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
          // Increase delay up to 30 seconds
          reconnectDelayRef.current = Math.min(reconnectDelayRef.current * 1.5, 30000);
        }, reconnectDelayRef.current);
      }
    };

    ws.onerror = (error) => {
      console.error('[WS Client] WebSocket connection error:', error);
      ws.close();
    };
  };

  useEffect(() => {
    if (token && user) {
      connect();
    } else {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setNotifications([]);
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [token, user]);

  const clearNotifications = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (!token) return;
    try {
      await fetch(`${API_URL}/notifications/read-all`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (err) {
      console.error('[WS Client] Failed to mark all notifications read:', err);
    }
  };

  const markAsRead = async (id: number) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    if (!token) return;
    try {
      await fetch(`${API_URL}/notifications/${id}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (err) {
      console.error('[WS Client] Failed to mark notification read:', err);
    }
  };

  return (
    <WebSocketContext.Provider
      value={{
        notifications,
        unreadCount,
        taskUpdateTrigger,
        clearNotifications,
        markAsRead
      }}
    >
      {children}
    </WebSocketContext.Provider>
  );
};

export const useWebSocket = () => {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error('useWebSocket must be used within a WebSocketProvider');
  }
  return context;
};
