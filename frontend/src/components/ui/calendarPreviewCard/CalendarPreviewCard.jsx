import { useMemo } from "react";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./CalendarPreviewCard.module.css";

const WEEKDAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

const getStartOfMonth = (date) =>
  new Date(date.getFullYear(), date.getMonth(), 1);
const getEndOfMonth = (date) =>
  new Date(date.getFullYear(), date.getMonth() + 1, 0);

const parseDateOnly = (value) => {
  if (!value) {
    return null;
  }

  const text = String(value);
  const parts = text.slice(0, 10).split("-").map(Number);
  if (parts.length !== 3 || parts.some((part) => Number.isNaN(part))) {
    return null;
  }

  const [year, month, day] = parts;
  return new Date(year, month - 1, day);
};

const startOfDay = (date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const resolveCurrentMonthDay = (payment, now) => {
  const sourceDate = parseDateOnly(payment?.due_date);
  if (!sourceDate) {
    return null;
  }

  if (payment?.frequency === "MONTHLY") {
    const day = sourceDate.getDate();
    const maxDay = getEndOfMonth(now).getDate();
    return Math.min(day, maxDay);
  }

  if (
    sourceDate.getFullYear() === now.getFullYear() &&
    sourceDate.getMonth() === now.getMonth()
  ) {
    return sourceDate.getDate();
  }

  return null;
};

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
      Math.min(day, getEndOfMonth(now).getDate()),
    );

    if (candidateThisMonth >= today) {
      return candidateThisMonth;
    }

    const nextMonthBase = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return new Date(
      nextMonthBase.getFullYear(),
      nextMonthBase.getMonth(),
      Math.min(day, getEndOfMonth(nextMonthBase).getDate()),
    );
  }

  return sourceDate >= today ? sourceDate : null;
};

function CalendarPreviewCard({ payments = [] }) {
  const { t, language } = useTranslate();
  const calendarData = useMemo(() => {
    const today = new Date();
    const todayDayNumber = today.getDate();
    const monthStart = getStartOfMonth(today);
    const monthEnd = getEndOfMonth(today);
    const weekdayOffset = (monthStart.getDay() + 6) % 7;
    const daysInMonth = monthEnd.getDate();

    const dueMap = new Map();

    for (const payment of payments) {
      if (payment?.status && payment.status !== "PENDING") {
        continue;
      }

      const day = resolveCurrentMonthDay(payment, today);
      if (!day) {
        continue;
      }

      const existing = dueMap.get(day) || [];
      dueMap.set(day, [...existing, payment]);
    }

    const cells = [];

    for (let index = 0; index < weekdayOffset; index += 1) {
      cells.push({
        key: `blank-${index}`,
        day: null,
        label: "",
        isBlank: true,
      });
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push({
        key: `day-${day}`,
        day,
        label: String(day),
        isBlank: false,
        isToday: day === todayDayNumber,
        hasDue: dueMap.has(day),
        dueItems: dueMap.get(day) || [],
      });
    }

    const upcomingPayment = payments
      .map((payment) => ({
        ...payment,
        dueDate: resolveNextDueDate(payment, today),
      }))
      .filter((payment) => payment.dueDate)
      .filter((payment) => !Number.isNaN(payment.dueDate.getTime()))
      .sort((a, b) => a.dueDate - b.dueDate)[0];

    return {
      monthLabel: today.toLocaleString(
        language === "az" ? "az-AZ" : language === "ru" ? "ru-RU" : "en-US",
        {
          month: "long",
          year: "numeric",
        },
      ),
      cells,
      upcomingPayment,
    };
  }, [payments]);

  return (
    <article className={styles.card}>
      <div className={styles.head}>
        <h3>{t("components.calendarPreview.title", "Calendar Preview")}</h3>
        <span>{calendarData.monthLabel}</span>
      </div>

      <div className={styles.weekDays}>
        {WEEKDAY_LABELS.map((label, index) => (
          <span key={`${label}-${index}`}>{label}</span>
        ))}
      </div>

      <div className={styles.daysRow}>
        {calendarData.cells.map((cell) => {
          if (cell.isBlank) {
            return <span key={cell.key} className={styles.blankDay} />;
          }

          const classes = [
            cell.isToday ? styles.todayDay : "",
            cell.hasDue ? styles.dueDay : "",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <span
              key={cell.key}
              className={classes}
              title={
                cell.dueItems[0]?.title ||
                t(
                  "components.calendarPreview.recurringDue",
                  "Recurring payment due",
                )
              }
            >
              {cell.label}
            </span>
          );
        })}
      </div>

      <div className={styles.alertBox}>
        <p className={styles.alertTitle}>
          {t(
            "components.calendarPreview.upcomingRecurring",
            "Upcoming Recurring Payment",
          )}
        </p>
        <p className={styles.alertText}>
          {calendarData.upcomingPayment
            ? t(
                "components.calendarPreview.paymentDueOn",
                "{title} is due on {date}.",
                {
                  title: calendarData.upcomingPayment.title,
                  date: calendarData.upcomingPayment.dueDate.toLocaleDateString(
                    language === "az"
                      ? "az-AZ"
                      : language === "ru"
                        ? "ru-RU"
                        : "en-US",
                    { month: "short", day: "numeric" },
                  ),
                },
              )
            : t(
                "components.calendarPreview.noRecurringThisMonth",
                "No recurring payments are scheduled for the current month.",
              )}
        </p>
      </div>
    </article>
  );
}

export default CalendarPreviewCard;
