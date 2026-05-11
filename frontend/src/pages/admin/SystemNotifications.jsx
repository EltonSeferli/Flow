import { useEffect, useState } from "react";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import IconButton from "@mui/material/IconButton";
import { adminApi } from "../../api/adminApi";
import { useTranslate } from "../../context/TranslateContext";
import styles from "./SystemNotifications.module.css";
import Button from "../../components/ui/button/Button";

const levelBadgeClassMap = {
  INFO: "badgeInfo",
  WARNING: "badgeWarning",
  ERROR: "badgeError",
};

const formatDateTime = (value) => {
  if (!value) return "-";

  try {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "-";
    }

    return new Intl.DateTimeFormat("en-GB", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(date);
  } catch {
    return "-";
  }
};

const getLogTimestamp = (log) => log?.created_at || log?.createdAt || null;

export default function SystemNotifications() {
  const { t } = useTranslate();
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    pages: 1,
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("");
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [error, setError] = useState("");

  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [telegramMessage, setTelegramMessage] = useState("");
  const [sendingTelegram, setSendingTelegram] = useState(false);
  const [telegramResult, setTelegramResult] = useState("");

  useEffect(() => {
    void loadLogs();
  }, [page, pageSize, search, level]);

  const loadLogs = async () => {
    try {
      setLoadingLogs(true);
      setError("");
      const res = await adminApi.getSystemLogs(page, pageSize, search, level);

      if (!res.ok) {
        setError(
          res.message ||
            t(
              "admin.systemNotifications.loadLogsFailed",
              "Failed to load logs",
            ),
        );
        return;
      }

      setLogs(res.data?.logs || []);
      setPagination(
        res.data?.pagination || {
          total: 0,
          page: 1,
          limit: pageSize,
          pages: 1,
        },
      );
    } catch (err) {
      setError(
        err.message ||
          t("admin.systemNotifications.loadLogsFailed", "Failed to load logs"),
      );
    } finally {
      setLoadingLogs(false);
    }
  };

  const openLogDetail = async (logId) => {
    try {
      setDetailLoading(true);
      setDetailOpen(true);
      setSelectedLog(null);

      const res = await adminApi.getSystemLogById(logId);
      if (!res.ok) {
        setError(
          res.message ||
            t(
              "admin.systemNotifications.loadDetailsFailed",
              "Failed to load log details",
            ),
        );
        setDetailOpen(false);
        return;
      }

      setSelectedLog(res.data?.log || null);
    } catch (err) {
      setError(
        err.message ||
          t(
            "admin.systemNotifications.loadDetailsFailed",
            "Failed to load log details",
          ),
      );
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSendTelegram = async () => {
    const message = telegramMessage.trim();
    if (!message) {
      setTelegramResult(
        t(
          "admin.systemNotifications.messageRequired",
          "Message cannot be empty",
        ),
      );
      return;
    }

    try {
      setSendingTelegram(true);
      setTelegramResult("");
      const res = await adminApi.broadcastTelegramMessage(message);

      if (!res.ok) {
        setTelegramResult(
          res.message ||
            t("admin.systemNotifications.broadcastFailed", "Broadcast failed"),
        );
        return;
      }

      const sentCount = res.data?.sentCount ?? 0;
      const total = res.data?.totalCandidates ?? 0;
      setTelegramResult(
        t(
          "admin.systemNotifications.messageSent",
          "Message sent to {sentCount}/{total} users",
          { sentCount, total },
        ),
      );
      setTelegramMessage("");
      await loadLogs();
    } catch (err) {
      setTelegramResult(
        err.message ||
          t("admin.systemNotifications.broadcastFailed", "Broadcast failed"),
      );
    } finally {
      setSendingTelegram(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.heroRow}>
        <div className={styles.heroText}>
          <h1>
            {t("admin.systemNotifications.title", "System & Notifications")}
          </h1>
          <p>
            {t(
              "admin.systemNotifications.subtitle",
              "Track admin events and send Telegram announcements to users.",
            )}
          </p>
        </div>
      </div>

      {error ? <div className={styles.errorBanner}>{error}</div> : null}

      <div className={styles.contentGrid}>
        <section className={styles.logsCard}>
          <div className={styles.sectionHeader}>
            <h2>{t("admin.systemNotifications.systemLogs", "System Logs")}</h2>
          </div>

          <div className={styles.filtersRow}>
            <input
              type="text"
              placeholder={t(
                "admin.systemNotifications.searchLogs",
                "Search logs...",
              )}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className={styles.filterInput}
            />

            <select
              value={level}
              onChange={(e) => {
                setLevel(e.target.value);
                setPage(1);
              }}
              className={styles.filterSelect}
            >
              <option value="">
                {t("admin.systemNotifications.allLevels", "All Levels")}
              </option>
              <option value="INFO">{t("admin.info", "Info")}</option>
              <option value="WARNING">{t("admin.warning", "Warning")}</option>
              <option value="ERROR">{t("admin.error", "Error")}</option>
            </select>
          </div>

          {loadingLogs ? (
            <div className={styles.loading}>
              {t("admin.systemNotifications.loadingLogs", "Loading logs...")}
            </div>
          ) : (
            <>
              <div className={styles.tableScroll}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>{t("admin.systemNotifications.time", "Time")}</th>
                      <th>{t("admin.systemNotifications.level", "Level")}</th>
                      <th>{t("admin.systemNotifications.action", "Action")}</th>
                      <th>
                        {t("admin.systemNotifications.message", "Message")}
                      </th>
                      <th>{t("admin.systemNotifications.info", "Info")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.length > 0 ? (
                      logs.map((log) => (
                        <tr key={log.id}>
                          <td>{formatDateTime(getLogTimestamp(log))}</td>
                          <td>
                            <span
                              className={`${styles.badge} ${styles[levelBadgeClassMap[log.level] || "badgeInfo"]}`}
                            >
                              {log.level}
                            </span>
                          </td>
                          <td className={styles.actionCell}>{log.action}</td>
                          <td className={styles.messageCell}>{log.message}</td>
                          <td>
                            <IconButton
                              size="small"
                              className={styles.iconBtn}
                              onClick={() => openLogDetail(log.id)}
                              aria-label={`log-info-${log.id}`}
                            >
                              <InfoOutlinedIcon fontSize="small" />
                            </IconButton>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className={styles.emptyCell}>
                          {t(
                            "admin.systemNotifications.noLogsFound",
                            "No logs found",
                          )}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className={styles.paginationRow}>
                <Button
                  size="sm"
                  type="button"
                  className={styles.paginationBtn}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  disabled={page <= 1}
                >
                  {t("admin.systemNotifications.prev", "Prev")}
                </Button>
                <span className={styles.pageInfo}>
                  {t(
                    "admin.systemNotifications.pageOf",
                    "Page {page} of {pages}",
                    {
                      page: pagination.page || page,
                      pages: pagination.pages || 1,
                    },
                  )}
                </span>
                <Button
                  size="sm"
                  type="button"
                  className={styles.paginationBtn}
                  onClick={() =>
                    setPage((prev) => Math.min(pagination.pages || 1, prev + 1))
                  }
                  disabled={page >= (pagination.pages || 1)}
                >
                  {t("admin.systemNotifications.next", "Next")}
                </Button>

                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className={styles.pageSizeSelect}
                >
                  <option value={10}>
                    {t("admin.systemNotifications.perPage", "{count} / page", {
                      count: 10,
                    })}
                  </option>
                  <option value={25}>
                    {t("admin.systemNotifications.perPage", "{count} / page", {
                      count: 25,
                    })}
                  </option>
                  <option value={50}>
                    {t("admin.systemNotifications.perPage", "{count} / page", {
                      count: 50,
                    })}
                  </option>
                </select>
              </div>
            </>
          )}
        </section>

        <aside className={styles.telegramCard}>
          <div className={styles.sectionHeader}>
            <h2>
              {t(
                "admin.systemNotifications.telegramMessage",
                "Telegram Message",
              )}
            </h2>
          </div>

          <p className={styles.cardDescription}>
            {t(
              "admin.systemNotifications.sendOneMessage",
              "Send one message to all users who connected Telegram.",
            )}
          </p>

          <textarea
            className={styles.messageInput}
            placeholder={t(
              "admin.systemNotifications.writeTelegramMessage",
              "Write your Telegram message...",
            )}
            value={telegramMessage}
            maxLength={4000}
            onChange={(e) => setTelegramMessage(e.target.value)}
          />

          <div className={styles.counterRow}>
            <span>{telegramMessage.length}/4000</span>
          </div>

          <Button
            type="button"
            className={styles.sendBtn}
            onClick={handleSendTelegram}
            disabled={sendingTelegram}
          >
            <SendRoundedIcon sx={{ fontSize: 16 }} />
            {sendingTelegram
              ? t("admin.systemNotifications.sending", "Sending...")
              : t(
                  "admin.systemNotifications.sendToAllUsers",
                  "Send to all users",
                )}
          </Button>

          {telegramResult ? (
            <div className={styles.telegramResult}>{telegramResult}</div>
          ) : null}
        </aside>
      </div>

      {detailOpen ? (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <h3>{t("admin.systemNotifications.logDetails", "Log Details")}</h3>

            {detailLoading ? (
              <div className={styles.loading}>
                {t(
                  "admin.systemNotifications.loadingDetails",
                  "Loading details...",
                )}
              </div>
            ) : selectedLog ? (
              <div className={styles.detailGrid}>
                <div>
                  <strong>
                    {t("admin.systemNotifications.detailId", "ID")}:
                  </strong>
                  <p>{selectedLog.id}</p>
                </div>
                <div>
                  <strong>
                    {t("admin.systemNotifications.time", "Time")}:
                  </strong>
                  <p>{formatDateTime(getLogTimestamp(selectedLog))}</p>
                </div>
                <div>
                  <strong>
                    {t("admin.systemNotifications.level", "Level")}:
                  </strong>
                  <p>{selectedLog.level}</p>
                </div>
                <div>
                  <strong>
                    {t("admin.systemNotifications.action", "Action")}:
                  </strong>
                  <p>{selectedLog.action}</p>
                </div>
                <div>
                  <strong>
                    {t("admin.systemNotifications.admin", "Admin")}:
                  </strong>
                  <p>
                    {selectedLog.actor?.full_name || "-"}
                    {selectedLog.actor?.email
                      ? ` (${selectedLog.actor.email})`
                      : ""}
                  </p>
                </div>
                <div>
                  <strong>{t("admin.systemNotifications.ip", "IP")}:</strong>
                  <p>{selectedLog.request_ip || "-"}</p>
                </div>
                <div>
                  <strong>
                    {t("admin.systemNotifications.userAgent", "User Agent")}:
                  </strong>
                  <p>{selectedLog.user_agent || "-"}</p>
                </div>
                <div>
                  <strong>
                    {t("admin.systemNotifications.messageLabel", "Message")}:
                  </strong>
                  <p>{selectedLog.message}</p>
                </div>
                <div>
                  <strong>
                    {t("admin.systemNotifications.details", "Details")}:
                  </strong>
                  <pre className={styles.detailsPre}>
                    {selectedLog.details
                      ? JSON.stringify(selectedLog.details, null, 2)
                      : t("admin.systemNotifications.noDetails", "No details")}
                  </pre>
                </div>
              </div>
            ) : (
              <div className={styles.loading}>
                {t(
                  "admin.systemNotifications.noDetailsFound",
                  "No details found.",
                )}
              </div>
            )}

            <div className={styles.modalActions}>
              <Button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => {
                  setDetailOpen(false);
                  setSelectedLog(null);
                }}
              >
                {t("common.close", "Close")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
