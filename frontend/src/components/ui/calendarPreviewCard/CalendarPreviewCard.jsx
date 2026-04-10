import { useMemo } from "react";
import styles from "./CalendarPreviewCard.module.css";

const WEEKDAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

const getStartOfMonth = (date) =>
  new Date(date.getFullYear(), date.getMonth(), 1);
const getEndOfMonth = (date) =>
  new Date(date.getFullYear(), date.getMonth() + 1, 0);

function CalendarPreviewCard({ payments = [] }) {
  const calendarData = useMemo(() => {
    const today = new Date();
    const monthStart = getStartOfMonth(today);
    const monthEnd = getEndOfMonth(today);
    const weekdayOffset = (monthStart.getDay() + 6) % 7;
    const daysInMonth = monthEnd.getDate();

    const dueMap = new Map();

    for (const payment of payments) {
      const dueDate = new Date(payment.due_date);
      if (Number.isNaN(dueDate.getTime())) {
        continue;
      }

      if (
        dueDate.getFullYear() !== today.getFullYear() ||
        dueDate.getMonth() !== today.getMonth()
      ) {
        continue;
      }

      const day = dueDate.getDate();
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
        hasDue: dueMap.has(day),
        dueItems: dueMap.get(day) || [],
      });
    }

    const upcomingPayment = payments
      .map((payment) => ({
        ...payment,
        dueDate: new Date(payment.due_date),
      }))
      .filter((payment) => !Number.isNaN(payment.dueDate.getTime()))
      .filter((payment) => payment.dueDate >= today)
      .sort((a, b) => a.dueDate - b.dueDate)[0];

    return {
      monthLabel: today.toLocaleString("en-US", {
        month: "long",
        year: "numeric",
      }),
      cells,
      upcomingPayment,
    };
  }, [payments]);

  return (
    <article className={styles.card}>
      <div className={styles.head}>
        <h3>Calendar Preview</h3>
        <span>{calendarData.monthLabel}</span>
      </div>

      <div className={styles.weekDays}>
        {WEEKDAY_LABELS.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>

      <div className={styles.daysRow}>
        {calendarData.cells.map((cell) => {
          if (cell.isBlank) {
            return <span key={cell.key} className={styles.blankDay} />;
          }

          const activeClass = cell.hasDue ? styles.activeDay : "";

          return (
            <span
              key={cell.key}
              className={activeClass}
              title={cell.dueItems[0]?.title || "Recurring payment due"}
            >
              {cell.label}
            </span>
          );
        })}
      </div>

      <div className={styles.alertBox}>
        <p className={styles.alertTitle}>Upcoming Recurring Payment</p>
        <p className={styles.alertText}>
          {calendarData.upcomingPayment
            ? `${calendarData.upcomingPayment.title} is due on ${calendarData.upcomingPayment.dueDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })}.`
            : "No recurring payments are scheduled for the current month."}
        </p>
      </div>
    </article>
  );
}

export default CalendarPreviewCard;
