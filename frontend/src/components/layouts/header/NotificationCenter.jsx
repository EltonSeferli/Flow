import { useEffect, useMemo, useRef, useState } from "react";
import NotificationsNoneRoundedIcon from "@mui/icons-material/NotificationsNoneRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import TodayRoundedIcon from "@mui/icons-material/TodayRounded";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import AccountBalanceWalletRoundedIcon from "@mui/icons-material/AccountBalanceWalletRounded";
import AccountBalanceRoundedIcon from "@mui/icons-material/AccountBalanceRounded";
import TrendingDownRoundedIcon from "@mui/icons-material/TrendingDownRounded";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import DescriptionRoundedIcon from "@mui/icons-material/DescriptionRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import MarkEmailReadRoundedIcon from "@mui/icons-material/MarkEmailReadRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { useNotifications } from "../../../context/NotificationContext";
import styles from "./NotificationCenter.module.css";

const ICON_BY_TYPE = {
  "payment-upcoming": ScheduleRoundedIcon,
  "payment-due-today": TodayRoundedIcon,
  "payment-overdue": WarningAmberRoundedIcon,
  "income-added": AccountBalanceWalletRoundedIcon,
  "expense-added": TrendingDownRoundedIcon,
  "transfer-added": SwapHorizRoundedIcon,
  "low-balance": AccountBalanceRoundedIcon,
  "monthly-report": DescriptionRoundedIcon,
};

function NotificationCenter() {
  const {
    notifications,
    unreadCount,
    isLoading,
    error,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef(null);

  const visibleNotifications = useMemo(
    () => notifications.slice(0, 8),
    [notifications],
  );

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handleOutsideClick = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const handleOpenChange = () => {
    setIsOpen((current) => !current);
  };

  const handleNotificationClick = (notificationId) => {
    markAsRead(notificationId);
  };

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        type="button"
        className={styles.trigger}
        onClick={handleOpenChange}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
        aria-expanded={isOpen}
      >
        <NotificationsNoneRoundedIcon sx={{ fontSize: 20 }} />
        {unreadCount > 0 ? (
          <span className={styles.badge}>
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {isOpen ? (
        <div className={styles.panel} role="dialog" aria-label="Notifications">
          <div className={styles.panelHead}>
            <div>
              <p>Notifications</p>
              <span>{unreadCount} unread</span>
            </div>

            <div className={styles.panelActions}>
              <button
                type="button"
                className={styles.iconAction}
                onClick={refreshNotifications}
                aria-label="Refresh notifications"
                title="Refresh"
              >
                <RefreshRoundedIcon sx={{ fontSize: 18 }} />
              </button>

              <button
                type="button"
                className={styles.iconAction}
                onClick={markAllAsRead}
                aria-label="Mark all notifications as read"
                title="Mark all as read"
              >
                <MarkEmailReadRoundedIcon sx={{ fontSize: 18 }} />
              </button>

              <button
                type="button"
                className={styles.iconAction}
                onClick={() => setIsOpen(false)}
                aria-label="Close notifications"
                title="Close"
              >
                <CloseRoundedIcon sx={{ fontSize: 18 }} />
              </button>
            </div>
          </div>

          <div className={styles.panelBody}>
            {isLoading ? (
              <div className={styles.emptyState}>Loading notifications...</div>
            ) : error ? (
              <div className={styles.emptyState}>{error}</div>
            ) : visibleNotifications.length > 0 ? (
              visibleNotifications.map((notification) => {
                const Icon =
                  ICON_BY_TYPE[notification.type] || CheckCircleRoundedIcon;

                return (
                  <button
                    key={notification.id}
                    type="button"
                    className={`${styles.notificationItem} ${notification.isRead ? styles.read : ""}`}
                    onClick={() => handleNotificationClick(notification.id)}
                  >
                    <span
                      className={`${styles.iconWrap} ${styles[String(notification.severity || "").toLowerCase()] || ""}`}
                    >
                      <Icon sx={{ fontSize: 18 }} />
                    </span>
                    <span className={styles.notificationBody}>
                      <strong>{notification.title}</strong>
                      <span>{notification.message}</span>
                    </span>
                    {!notification.isRead ? (
                      <span className={styles.unreadDot} />
                    ) : null}
                  </button>
                );
              })
            ) : (
              <div className={styles.emptyState}>Aktiv bildiriş yoxdur.</div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default NotificationCenter;
