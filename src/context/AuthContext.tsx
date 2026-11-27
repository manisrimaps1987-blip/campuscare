import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { io, Socket } from 'socket.io-client';
import { apiRequest, getAccessToken, setAccessToken } from '../lib/api';
import { NotificationItem, User } from '../types';

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  studentId?: string;
  phone?: string;
  hostelOrBlock?: string;
}

interface AuthContextValue {
  user: User | null;
  isLoadingSession: boolean;
  socket: Socket | null;
  isSocketConnected: boolean;
  notifications: NotificationItem[];
  unreadCount: number;
  toastQueue: NotificationItem[];
  dismissToast: (id: string) => void;
  login: (email: string, password: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  demoLogin: (params: { role?: 'student' | 'staff' | 'admin'; email?: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  updateUserLocal: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toastQueue, setToastQueue] = useState<NotificationItem[]>([]);
  const socketRef = useRef<Socket | null>(null);

  const dismissToast = useCallback((id: string) => {
    setToastQueue((prev) => prev.filter((item) => item._id !== id));
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!getAccessToken()) return;
    try {
      const data = await apiRequest<{
        notifications: NotificationItem[];
        unreadCount: number;
      }>('/api/notifications');
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      // Ignore transient notification fetch failures
    }
  }, []);

  const connectRealtimeSocket = useCallback((token: string) => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }

    const client = io({
      path: '/socket.io',
      auth: { token },
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
    });

    client.on('connect', () => {
      setIsSocketConnected(true);
    });

    client.on('disconnect', () => {
      setIsSocketConnected(false);
    });

    client.on('notification:new', (incoming: NotificationItem) => {
      setNotifications((prev) => {
        if (prev.some((n) => n._id === incoming._id)) return prev;
        return [incoming, ...prev];
      });
      setUnreadCount((prev) => prev + 1);
      setToastQueue((prev) => {
        if (prev.some((n) => n._id === incoming._id)) return prev;
        return [incoming, ...prev].slice(0, 4);
      });
      setTimeout(() => {
        setToastQueue((prev) => prev.filter((n) => n._id !== incoming._id));
      }, 5500);
    });

    socketRef.current = client;
    setSocket(client);
  }, []);

  const disconnectSocket = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setSocket(null);
    setIsSocketConnected(false);
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const data = await apiRequest<{ token: string; user: User }>('/api/auth/me');
      setAccessToken(data.token);
      setUser(data.user);
      connectRealtimeSocket(data.token);
      await refreshNotifications();
    } catch {
      setAccessToken(null);
      setUser(null);
      disconnectSocket();
    } finally {
      setIsLoadingSession(false);
    }
  }, [connectRealtimeSocket, disconnectSocket, refreshNotifications]);

  useEffect(() => {
    void refreshSession();
    return () => {
      disconnectSocket();
    };
  }, [refreshSession, disconnectSocket]);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAccessToken(data.token);
      setUser(data.user);
      connectRealtimeSocket(data.token);
      await refreshNotifications();
      return data.user;
    },
    [connectRealtimeSocket, refreshNotifications]
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const data = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      setAccessToken(data.token);
      setUser(data.user);
      connectRealtimeSocket(data.token);
      await refreshNotifications();
      return data.user;
    },
    [connectRealtimeSocket, refreshNotifications]
  );

  const demoLogin = useCallback(
    async (params: { role?: 'student' | 'staff' | 'admin'; email?: string }) => {
      const data = await apiRequest<{ token: string; user: User }>('/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify(params),
      });
      setAccessToken(data.token);
      setUser(data.user);
      connectRealtimeSocket(data.token);
      await refreshNotifications();
      return data.user;
    },
    [connectRealtimeSocket, refreshNotifications]
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Proceed with local cleanup
    }
    setAccessToken(null);
    setUser(null);
    setNotifications([]);
    setUnreadCount(0);
    setToastQueue([]);
    disconnectSocket();
  }, [disconnectSocket]);

  const markNotificationRead = useCallback(async (id: string) => {
    await apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' });
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    await apiRequest('/api/notifications/read-all', { method: 'PATCH' });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }, []);

  const updateUserLocal = useCallback((updated: User) => {
    setUser(updated);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoadingSession,
        socket,
        isSocketConnected,
        notifications,
        unreadCount,
        toastQueue,
        dismissToast,
        login,
        register,
        demoLogin,
        logout,
        refreshSession,
        refreshNotifications,
        markNotificationRead,
        markAllNotificationsRead,
        updateUserLocal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
