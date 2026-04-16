import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import EventRepeatRoundedIcon from "@mui/icons-material/EventRepeatRounded";
import { useMemo } from "react";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./ReconciliationCard.module.css";

const parseDateOnly = (value) => {
  if (!value) {
    return null;
  }

  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number);

  if ([year, month, day].some((part) => Number.isNaN(part))) {
    return null;
  }

  return new Date(year, month - 1, day);
};

const startOfDay = (date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const formatAmount = (value) =>
  `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(Number(value || 0))} AZN`;

const resolveNextDueDate = (payment, now) => {
  const sourceDate = parseDateOnly(payment?.due_date);
  if (!sourceDate) {
    return null;
  }

  const today = startOfDay(now);

  if (payment?.frequency === "MONTHLY") {
    const day = sourceDate.getDate();

    const candidateThisMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      Math.min(
        day,
        new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(),
      ),
    );

    if (candidateThisMonth >= today) {
      return candidateThisMonth;
    }

    const nextMonthBase = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return new Date(
      nextMonthBase.getFullYear(),
      nextMonthBase.getMonth(),
      Math.min(
        day,
        new Date(
          nextMonthBase.getFullYear(),
          nextMonthBase.getMonth() + 1,
          0,
        ).getDate(),
      ),
    );
  }

  return sourceDate >= today ? sourceDate : null;
};

function ReconciliationCard({ payments = [] }) {
  const { t, language } = useTranslate();
  const { upcomingThreeDays, next48Hours, next48HoursSummary } = useMemo(() => {
    const now = new Date();
    const inThreeDays = new Date(now);
    inThreeDays.setDate(inThreeDays.getDate() + 3);

    const upcoming = (payments || [])
      .filter((payment) => payment?.status === "PENDING")
      .map((payment) => ({
        ...payment,
        nextDueDate: resolveNextDueDate(payment, now),
      }))
      .filter((payment) => payment.nextDueDate)
      .filter((payment) => payment.nextDueDate <= inThreeDays)
      .sort((a, b) => a.nextDueDate - b.nextDueDate);

    const next48Hours = upcoming.filter((item) => {
      const diff = item.nextDueDate.getTime() - now.getTime();
      return diff >= 0 && diff <= 48 * 60 * 60 * 1000;
    });

    const summaryItems = next48Hours
      .slice(0, 2)
      .map((item) => `${item.title} (${formatAmount(item.amount)})`)
      .join(", ");

    return {
      upcomingThreeDays: upcoming,
      next48Hours,
      next48HoursSummary:
        next48Hours.length > 0
          ? t(
              "components.reconciliation.next48WithCount",
              "You have {count} payment{suffix} due in the next 48 hours: {items}.",
              {
                count: next48Hours.length,
                suffix: next48Hours.length > 1 ? "s" : "",
                items: summaryItems,
              },
            )
          : t(
              "components.reconciliation.noPlanned48h",
              "No planned payments in the next 48 hours.",
            ),
    };
  }, [payments, t]);

  const upcomingCountText = t(
    "components.reconciliation.dueIn3Days",
    "{count} due in 3 days",
    {
      count: upcomingThreeDays.length,
    },
  );

  return (
    <article className={styles.card}>
      <div className={styles.head}>
        <span className={styles.iconBadge}>
          <InfoOutlinedIcon sx={{ fontSize: 20 }} className={styles.infoIcon} />
        </span>

        <div className={styles.headText}>
          <h4>
            {t(
              "components.reconciliation.upcomingPayments",
              "Upcoming Payments",
            )}
          </h4>
          <p>
            {t(
              "components.reconciliation.keepVisible",
              "Keep near-term obligations visible at all times.",
            )}
          </p>
        </div>

        <span className={styles.headStat}>{upcomingCountText}</span>
      </div>

      <div className={styles.summaryPanel}>
        <p className={styles.summaryLabel}>
          {t("components.reconciliation.snapshot48h", "48-Hour Snapshot")}
        </p>
        <p className={styles.summaryText}>{next48HoursSummary}</p>
      </div>

      {upcomingThreeDays.length > 0 ? (
        <div className={styles.list}>
          {upcomingThreeDays.map((item) => (
            <div key={item.id} className={styles.listItem}>
              <div>
                <span className={styles.listTitle}>{item.title}</span>
                <span className={styles.listMeta}>
                  {t("recurring.duePrefix", "Due")}{" "}
                  {item.nextDueDate.toLocaleDateString(
                    language === "az"
                      ? "az-AZ"
                      : language === "ru"
                        ? "ru-RU"
                        : "en-US",
                    {
                      month: "short",
                      day: "numeric",
                    },
                  )}
                </span>
              </div>
              <span className={styles.amountPill}>
                {formatAmount(item.amount)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className={styles.emptyText}>
          {t(
            "components.reconciliation.noPayments3Days",
            "No payments are scheduled within the next 3 days.",
          )}
        </p>
      )}

      <button
        type="button"
        className={styles.fab}
        aria-label={t(
          "components.reconciliation.upcomingPayments",
          "Upcoming Payments",
        )}
      >
        <EventRepeatRoundedIcon sx={{ fontSize: 20 }} />
      </button>
    </article>
  );
}

export default ReconciliationCard;
