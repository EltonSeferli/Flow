const AZ_MONTH_NAMES = [
  "Yanvar",
  "Fevral",
  "Mart",
  "Aprel",
  "May",
  "İyun",
  "İyul",
  "Avqust",
  "Sentyabr",
  "Oktyabr",
  "Noyabr",
  "Dekabr",
];

const PLANNED_PAYMENT_NOTIFICATION_TYPES = new Set([
  "payment-upcoming",
  "payment-due-today",
  "payment-overdue",
]);

const startOfDay = (date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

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

const formatAzNumber = (value) =>
  new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const formatAzDate = (date) =>
  `${date.getDate()} ${AZ_MONTH_NAMES[date.getMonth()]}`;

const getDaysBetween = (laterDate, earlierDate) => {
  const later = startOfDay(laterDate);
  const earlier = startOfDay(earlierDate);
  return Math.round((later.getTime() - earlier.getTime()) / 86400000);
};

const formatDateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const buildPlannedPaymentNotificationDefs = ({
  recurringPayments = [],
  today = new Date(),
}) => {
  const todayStart = startOfDay(today);
  const notificationDefs = [];

  for (const payment of recurringPayments) {
    if (payment.status !== "PENDING") {
      continue;
    }

    const dueDate = parseDateOnly(payment.due_date);
    if (!dueDate) {
      continue;
    }

    const daysUntilDue = getDaysBetween(dueDate, todayStart);
    const amountLabel = `${formatAzNumber(payment.amount)} AZN`;
    const dueDateLabel = formatAzDate(dueDate);
    const dateKey = formatDateKey(today);

    if (daysUntilDue === 3) {
      notificationDefs.push({
        notification_key: `payment-upcoming:${payment.id}:${dateKey}`,
        type: "payment-upcoming",
        title: "Upcoming Payment",
        message: `Your upcoming payment is due in 3 days: ${payment.title} (${amountLabel}) - ${dueDateLabel}.`,
        severity: "INFO",
        metadata: {
          paymentId: payment.id,
          dueDate: payment.due_date,
          daysUntilDue,
        },
      });
      continue;
    }

    if (daysUntilDue === 0) {
      notificationDefs.push({
        notification_key: `payment-due-today:${payment.id}:${dateKey}`,
        type: "payment-due-today",
        title: "Payment Due Today",
        message: `You have a payment due today: ${payment.title}.`,
        severity: "WARNING",
        metadata: {
          paymentId: payment.id,
          dueDate: payment.due_date,
        },
      });
      continue;
    }

    if (daysUntilDue < 0) {
      notificationDefs.push({
        notification_key: `payment-overdue:${payment.id}:${dateKey}`,
        type: "payment-overdue",
        title: "Overdue Payment",
        message: `Attention! ${payment.title} is overdue by ${Math.abs(daysUntilDue)} day${Math.abs(daysUntilDue) > 1 ? "s" : ""}.`,
        severity: "DANGER",
        metadata: {
          paymentId: payment.id,
          dueDate: payment.due_date,
          daysOverdue: Math.abs(daysUntilDue),
        },
      });
    }
  }

  return notificationDefs;
};

const buildNotificationEmailSubject = (type) => {
  switch (type) {
    case "payment-upcoming":
      return "Upcoming Payment Notification";
    case "payment-due-today":
      return "Payment Due Today";
    case "payment-overdue":
      return "Overdue Payment Alert";
    default:
      return "FinanceX Notification";
  }
};

const buildNotificationEmailHtml = (fullName, message) => `
  <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937;">
    <h2 style="margin: 0 0 12px; color: #1f2c8b;">FinanceX Notification</h2>
    <p style="margin: 0 0 8px;">Hello ${fullName || "user"},</p>
    <p style="margin: 0 0 14px;">${message}</p>
    <p style="margin: 0; color: #6b7280; font-size: 13px;">This email was sent automatically by FinanceX.</p>
  </div>
`;

const formatAzDateDots = (value) => {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
};

const formatAmount = (value, sign = "") =>
  `${sign}${formatAzNumber(value).replace(/,/g, ",")} AZN`;

const buildNotificationTelegramText = (notification) => {
  const metadata = notification.metadata || {};

  if (notification.type === "expense-added") {
    return [
      "🔔 FinanceX Bildirişi",
      "",
      "➖ Yeni Xərc",
      "────────────────────",
      `💰 Məbləğ: ${formatAmount(metadata.amount, "-")}`,
      `💳 Hesab: ${metadata.accountName || "Hesab"}`,
      `🏷 Kateqoriya: ${metadata.categoryName || "Kateqoriya yoxdur"}`,
      `🗓 Tarix: ${formatAzDateDots(metadata.transactionDate || notification.createdAt)}`,
      "────────────────────",
      `Cari balansınız: ${formatAmount(metadata.accountBalance || 0)}`,
    ].join("\n");
  }

  if (notification.type === "income-added") {
    return [
      "🔔 FinanceX Bildirişi",
      "",
      "🟢 Yeni Gəlir",
      "────────────────────",
      `💰 Məbləğ: ${formatAmount(metadata.amount, "+")}`,
      `💳 Hesab: ${metadata.accountName || "Hesab"}`,
      `🏷 Kateqoriya: ${metadata.categoryName || "Kateqoriya yoxdur"}`,
      `🗓 Tarix: ${formatAzDateDots(metadata.transactionDate || notification.createdAt)}`,
      "────────────────────",
      `Cari balansınız: ${formatAmount(metadata.accountBalance || 0)}`,
    ].join("\n");
  }

  if (notification.type === "transfer-added") {
    return [
      "🔔 FinanceX Bildirişi",
      "",
      "🔁 Yeni Transfer",
      "────────────────────",
      `💰 Məbləğ: ${formatAmount(metadata.amount)}`,
      `📤 Göndərən hesab: ${metadata.fromAccountName || "Unknown"}`,
      `📥 Qəbul edən hesab: ${metadata.toAccountName || "Unknown"}`,
      `🗓 Tarix: ${formatAzDateDots(metadata.transactionDate || notification.createdAt)}`,
    ].join("\n");
  }

  if (
    ["payment-upcoming", "payment-due-today", "payment-overdue"].includes(
      notification.type,
    )
  ) {
    return [
      "🔔 FinanceX Bildirişi",
      "",
      `📌 ${notification.title}`,
      "────────────────────",
      `📝 ${notification.message}`,
    ].join("\n");
  }

  return [
    "🔔 FinanceX Bildirişi",
    "",
    `📌 ${notification.title}`,
    "────────────────────",
    `📝 ${notification.message}`,
  ].join("\n");
};

module.exports = {
  PLANNED_PAYMENT_NOTIFICATION_TYPES,
  buildPlannedPaymentNotificationDefs,
  buildNotificationEmailSubject,
  buildNotificationEmailHtml,
  buildNotificationTelegramText,
};
