/* eslint-disable react-refresh/only-export-components */
import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "./AuthContext";
import { financexApi } from "../api/financexApi";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [feed, setFeed] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setFeed([]);
      setError("");
      return;
    }

    try {
      setError("");
      setIsLoading(true);

      const notifications = await financexApi.getNotifications();
      setFeed(Array.isArray(notifications) ? notifications : []);
    } catch (loadError) {
      setError(loadError.message || "Bildirisler yuklenmedi.");
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void loadNotifications();

    if (!isAuthenticated) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      void loadNotifications();
    }, 60000);

    return () => window.clearInterval(timer);
  }, [isAuthenticated, loadNotifications]);

  const markAsRead = useCallback(
    async (notificationId) => {
      if (!isAuthenticated) {
        return;
      }

      try {
        await financexApi.markNotificationAsRead(notificationId);
        await loadNotifications();
      } catch (markError) {
        setError(markError.message || "Bildiriş oxunmuş kimi işarələnmədi.");
      }
    },
    [isAuthenticated, loadNotifications],
  );

  const markAllAsRead = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }

    try {
      await financexApi.markAllNotificationsAsRead();
      await loadNotifications();
    } catch (markError) {
      setError(markError.message || "Bildirişlər oxunmuş kimi işarələnmədi.");
    }
  }, [isAuthenticated, loadNotifications]);

  const unreadCount = useMemo(
    () => feed.filter((notification) => !notification.isRead).length,
    [feed],
  );

  const value = useMemo(
    () => ({
      notifications: feed,
      unreadCount,
      isLoading,
      error,
      refreshNotifications: loadNotifications,
      markAsRead,
      markAllAsRead,
    }),
    [
      error,
      isLoading,
      loadNotifications,
      markAllAsRead,
      markAsRead,
      unreadCount,
    ],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = React.useContext(NotificationContext);

  if (!context) {
    throw new Error(
      "useNotifications must be used within NotificationProvider",
    );
  }

  return context;
}
