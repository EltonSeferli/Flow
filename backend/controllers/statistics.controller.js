const { Op, fn, col } = require("sequelize");
const ExcelJS = require("exceljs");
const {
  Transaction,
  Category,
  Account,
  RecurringPayment,
  Notification,
  User,
} = require("../models");
const {
  buildPlannedPaymentNotificationDefs,
} = require("../services/plannedPaymentNotifications.service");
const { sendTelegramMessage } = require("../utils/telegram");

const getMonthRange = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0);
  return { start, end };
};

const getLastMonths = (count = 6) => {
  const now = new Date();
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - (count - 1 - index),
      1,
    );
    return {
      date,
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      label: date.toLocaleString("en-US", { month: "short" }).toUpperCase(),
    };
  });
};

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

const upsertGeneratedNotification = async (userId, notification) => {
  const existing = await Notification.findOne({
    where: {
      user_id: userId,
      notification_key: notification.notification_key,
    },
  });

  if (existing) {
    const wasRead = Boolean(existing.is_read);
    const readAt = wasRead ? existing.read_at : null;

    await existing.update({
      type: notification.type,
      title: notification.title,
      message: notification.message,
      severity: notification.severity,
      metadata: notification.metadata || null,
      is_read: wasRead,
      read_at: readAt,
    });

    return {
      notification: existing,
      created: false,
    };
  }

  const createdNotification = await Notification.create({
    user_id: userId,
    notification_key: notification.notification_key,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    severity: notification.severity,
    metadata: notification.metadata || null,
  });

  return {
    notification: createdNotification,
    created: true,
  };
};

const buildCurrentNotifications = async (userId) => {
  const today = new Date();
  const todayStart = startOfDay(today);

  const [accounts, recurringPayments, transactions] = await Promise.all([
    Account.findAll({
      where: {
        user_id: userId,
        deleted: false,
      },
      order: [["name", "ASC"]],
    }),
    RecurringPayment.findAll({
      where: { user_id: userId },
      include: [{ model: Account, as: "account" }],
      order: [["due_date", "ASC"]],
    }),
    Transaction.findAll({
      where: { user_id: userId },
      include: [
        { model: Category, as: "category" },
        { model: Account, as: "fromAccount" },
        { model: Account, as: "toAccount" },
      ],
      order: [["transaction_date", "DESC"]],
      limit: 100,
    }),
  ]);

  const notificationDefs = [];

  const isTransactionToday = (transaction) => {
    const transactionDate = new Date(transaction.transaction_date);
    return (
      transactionDate.getFullYear() === today.getFullYear() &&
      transactionDate.getMonth() === today.getMonth() &&
      transactionDate.getDate() === today.getDate()
    );
  };

  const plannedPaymentNotifications = buildPlannedPaymentNotificationDefs({
    recurringPayments,
    today,
  });

  notificationDefs.push(...plannedPaymentNotifications);

  const todayIncomeTransactions = transactions
    .filter((transaction) => {
      if (transaction.type !== "INCOME") {
        return false;
      }

      return isTransactionToday(transaction);
    })
    .slice(0, 3);

  for (const transaction of todayIncomeTransactions) {
    const accountName = transaction.toAccount?.name || "Hesab";
    const accountBalance = Number(transaction.toAccount?.balance || 0);
    notificationDefs.push({
      notification_key: `income:${transaction.id}`,
      type: "income-added",
      title: "Yeni gəlir",
      message: `Yeni gəlir əlavə olundu: +${formatAzNumber(transaction.amount)} AZN (${accountName}).`,
      severity: "SUCCESS",
      metadata: {
        transactionId: transaction.id,
        accountId: transaction.to_account_id,
        amount: Number(transaction.amount || 0),
        accountName,
        accountBalance,
        categoryName: transaction.category?.name || "Kateqoriya yoxdur",
        transactionDate: transaction.transaction_date,
      },
    });
  }

  const todayExpenseTransactions = transactions
    .filter((transaction) => {
      if (transaction.type !== "EXPENSE") {
        return false;
      }

      return isTransactionToday(transaction);
    })
    .slice(0, 3);

  for (const transaction of todayExpenseTransactions) {
    const accountName = transaction.fromAccount?.name || "Hesab";
    const accountBalance = Number(transaction.fromAccount?.balance || 0);
    notificationDefs.push({
      notification_key: `expense:${transaction.id}`,
      type: "expense-added",
      title: "Yeni xərc",
      message: `Yeni xərc əlavə olundu: -${formatAzNumber(transaction.amount)} AZN (${accountName}).`,
      severity: "WARNING",
      metadata: {
        transactionId: transaction.id,
        accountId: transaction.from_account_id,
        amount: Number(transaction.amount || 0),
        accountName,
        accountBalance,
        categoryName: transaction.category?.name || "Kateqoriya yoxdur",
        transactionDate: transaction.transaction_date,
      },
    });
  }

  const todayTransferTransactions = transactions
    .filter((transaction) => {
      if (transaction.type !== "TRANSFER") {
        return false;
      }

      return isTransactionToday(transaction);
    })
    .slice(0, 3);

  for (const transaction of todayTransferTransactions) {
    const fromAccountName = transaction.fromAccount?.name || "Unknown";
    const toAccountName = transaction.toAccount?.name || "Unknown";

    notificationDefs.push({
      notification_key: `transfer:${transaction.id}`,
      type: "transfer-added",
      title: "Transfer əməliyyatı",
      message: `Transfer əlavə olundu: ${formatAzNumber(transaction.amount)} AZN (${fromAccountName} -> ${toAccountName}).`,
      severity: "INFO",
      metadata: {
        transactionId: transaction.id,
        fromAccountId: transaction.from_account_id,
        toAccountId: transaction.to_account_id,
        amount: Number(transaction.amount || 0),
        fromAccountName,
        toAccountName,
        transactionDate: transaction.transaction_date,
      },
    });
  }

  for (const account of accounts) {
    const balance = Number(account.balance || 0);
    if (balance >= 50) {
      continue;
    }

    notificationDefs.push({
      notification_key: `low-balance:${account.id}`,
      type: "low-balance",
      title: "Balans xəbərdarlığı",
      message: `Balans azaldı: ${account.name} balansınız 50 AZN-dən aşağı düşüb.`,
      severity: "DANGER",
      metadata: {
        accountId: account.id,
        balance,
      },
    });
  }

  const lastDayOfMonth = new Date(
    today.getFullYear(),
    today.getMonth() + 1,
    0,
  ).getDate();
  if (today.getDate() === lastDayOfMonth) {
    const previousMonth = new Date(
      today.getFullYear(),
      today.getMonth() - 1,
      1,
    );

    notificationDefs.push({
      notification_key: `monthly-report:${previousMonth.getFullYear()}-${String(previousMonth.getMonth() + 1).padStart(2, "0")}`,
      type: "monthly-report",
      title: "Aylıq hesabat",
      message: `Aylıq hesabatınız hazırdır (${AZ_MONTH_NAMES[previousMonth.getMonth()]} ayı üçün).`,
      severity: "INFO",
      metadata: {
        month: previousMonth.getMonth() + 1,
        year: previousMonth.getFullYear(),
      },
    });
  }

  for (const notificationDef of notificationDefs) {
    await upsertGeneratedNotification(userId, notificationDef);
  }
};

const getMonthlySummary = async (req, res) => {
  try {
    const { start, end } = getMonthRange();

    const rows = await Transaction.findAll({
      attributes: [
        "type",
        [fn("COALESCE", fn("SUM", col("amount")), 0), "total"],
      ],
      where: {
        user_id: req.user.id,
        type: { [Op.in]: ["INCOME", "EXPENSE"] },
        transaction_date: {
          [Op.gte]: start,
          [Op.lt]: end,
        },
      },
      group: ["type"],
      raw: true,
    });

    const summary = {
      income: 0,
      expense: 0,
    };

    for (const row of rows) {
      if (row.type === "INCOME") {
        summary.income = Number(Number(row.total).toFixed(2));
      }
      if (row.type === "EXPENSE") {
        summary.expense = Number(Number(row.total).toFixed(2));
      }
    }

    return res.status(200).json({
      ok: true,
      data: summary,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

const getCategoryBreakdown = async (req, res) => {
  try {
    const type = (req.query.type || "EXPENSE").toUpperCase();
    if (!["INCOME", "EXPENSE"].includes(type)) {
      return res.status(400).json({
        ok: false,
        message: "type query must be INCOME or EXPENSE",
      });
    }

    const rows = await Transaction.findAll({
      attributes: [
        [col("category.id"), "category_id"],
        [col("category.name"), "category_name"],
        [fn("SUM", col("Transaction.amount")), "total_amount"],
      ],
      include: [
        {
          model: Category,
          as: "category",
          attributes: [],
          required: true,
        },
      ],
      where: {
        user_id: req.user.id,
        type,
      },
      group: ["category.id", "category.name"],
      raw: true,
    });

    const totalAmount = rows.reduce(
      (sum, row) => sum + Number(row.total_amount),
      0,
    );

    const breakdown = rows.map((row) => {
      const categoryTotal = Number(row.total_amount);
      const percentage =
        totalAmount === 0
          ? 0
          : Number(((categoryTotal / totalAmount) * 100).toFixed(2));

      return {
        category_id: row.category_id,
        category_name: row.category_name,
        total_amount: Number(categoryTotal.toFixed(2)),
        percentage,
      };
    });

    return res.status(200).json({
      ok: true,
      data: {
        type,
        total_amount: Number(totalAmount.toFixed(2)),
        breakdown,
      },
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

const getCashFlowTrend = async (req, res) => {
  try {
    const months = getLastMonths(6);
    const firstMonth = months[0].date;
    const now = new Date();
    const monthEnd = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      1,
      0,
      0,
      0,
      0,
    );

    const rows = await Transaction.findAll({
      attributes: ["type", "amount", "transaction_date"],
      where: {
        user_id: req.user.id,
        type: { [Op.in]: ["INCOME", "EXPENSE"] },
        transaction_date: {
          [Op.gte]: firstMonth,
          [Op.lt]: monthEnd,
        },
      },
      raw: true,
    });

    const totalsByMonth = new Map(
      months.map((month) => [
        month.key,
        {
          month_key: month.key,
          month_label: month.label,
          income: 0,
          expense: 0,
        },
      ]),
    );

    for (const row of rows) {
      const date = new Date(row.transaction_date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const bucket = totalsByMonth.get(monthKey);

      if (!bucket) {
        continue;
      }

      if (row.type === "INCOME") {
        bucket.income += Number(row.amount);
      }

      if (row.type === "EXPENSE") {
        bucket.expense += Number(row.amount);
      }
    }

    const trend = Array.from(totalsByMonth.values()).map((item) => ({
      ...item,
      income: Number(item.income.toFixed(2)),
      expense: Number(item.expense.toFixed(2)),
    }));

    return res.status(200).json({
      ok: true,
      data: {
        trend,
      },
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

const getNotifications = async (req, res) => {
  try {
    await buildCurrentNotifications(req.user.id);

    const notifications = await Notification.findAll({
      where: { user_id: req.user.id },
      order: [
        ["is_read", "ASC"],
        ["createdAt", "DESC"],
      ],
    });

    return res.status(200).json({
      ok: true,
      data: notifications.map((item) => ({
        id: item.id,
        type: item.type,
        title: item.title,
        message: item.message,
        severity: item.severity,
        isRead: item.is_read,
        readAt: item.read_at,
        createdAt: item.createdAt,
        notificationKey: item.notification_key,
        metadata: item.metadata,
      })),
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

const markNotificationAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOne({
      where: {
        id: req.params.id,
        user_id: req.user.id,
      },
    });

    if (!notification) {
      return res.status(404).json({
        ok: false,
        message: "notification not found",
      });
    }

    await notification.update({
      is_read: true,
      read_at: notification.read_at || new Date(),
    });

    return res.status(200).json({
      ok: true,
      data: { id: notification.id },
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

const markAllNotificationsAsRead = async (req, res) => {
  try {
    await Notification.update(
      {
        is_read: true,
        read_at: new Date(),
      },
      {
        where: {
          user_id: req.user.id,
          is_read: false,
        },
      },
    );

    return res.status(200).json({
      ok: true,
      data: { updated: true },
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

const testTelegramNotification = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ["id", "telegram_enabled", "telegram_chat_id"],
    });

    if (!user) {
      return res.status(404).json({
        ok: false,
        message: "User not found",
      });
    }

    if (!user.telegram_enabled) {
      return res.status(400).json({
        ok: false,
        message: "Telegram is disabled for this user",
      });
    }

    if (!user.telegram_chat_id) {
      return res.status(400).json({
        ok: false,
        message: "Telegram chat id is not configured for this user",
      });
    }

    const message = [
      "FinanceX Notification",
      "Telegram test",
      `User ${req.user.id} test at ${new Date().toISOString()}`,
    ].join("\n");

    const telegramResult = await sendTelegramMessage(
      message,
      user.telegram_chat_id,
    );

    if (!telegramResult.sent) {
      return res.status(400).json({
        ok: false,
        message: "telegram send failed",
        data: telegramResult,
      });
    }

    return res.status(200).json({
      ok: true,
      message: "telegram message sent",
      data: telegramResult,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

const exportStatistics = async (req, res) => {
  try {
    const months = getLastMonths(6);
    const firstMonth = months[0].date;
    const now = new Date();
    const monthEnd = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      1,
      0,
      0,
      0,
      0,
    );

    const rows = await Transaction.findAll({
      attributes: ["type", "amount", "transaction_date"],
      where: {
        user_id: req.user.id,
        type: { [Op.in]: ["INCOME", "EXPENSE"] },
        transaction_date: {
          [Op.gte]: firstMonth,
          [Op.lt]: monthEnd,
        },
      },
      raw: true,
    });

    const totalsByMonth = new Map(
      months.map((month) => [
        month.key,
        {
          month_key: month.key,
          month_label: month.label,
          income: 0,
          expense: 0,
        },
      ]),
    );

    for (const row of rows) {
      const date = new Date(row.transaction_date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const bucket = totalsByMonth.get(monthKey);

      if (!bucket) {
        continue;
      }

      if (row.type === "INCOME") {
        bucket.income += Number(row.amount);
      }

      if (row.type === "EXPENSE") {
        bucket.expense += Number(row.amount);
      }
    }

    const trendRows = Array.from(totalsByMonth.values())
      .map((item) => ({
        ...item,
        income: Number(item.income.toFixed(2)),
        expense: Number(item.expense.toFixed(2)),
      }))
      .reverse();

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "FinanceX";
    workbook.created = new Date();
    workbook.modified = new Date();

    const worksheet = workbook.addWorksheet("Statistics", {
      views: [{ state: "frozen", ySplit: 1 }],
    });

    worksheet.columns = [
      { header: "Reporting Period", key: "period", width: 20 },
      { header: "Gross Revenue", key: "revenue", width: 18 },
      { header: "Operating Cost", key: "cost", width: 18 },
      { header: "Net Margin", key: "margin", width: 18 },
      { header: "Status", key: "status", width: 14 },
    ];

    const liveMonthKey = trendRows[0]?.month_key;

    worksheet.addRows(
      trendRows.map((row) => ({
        period: row.month_label,
        revenue: row.income,
        cost: row.expense,
        margin: Number((row.income - row.expense).toFixed(2)),
        status: row.month_key === liveMonthKey ? "LIVE" : "CLOSED",
      })),
    );

    worksheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1F2C8B" },
      };
      cell.alignment = { vertical: "middle", horizontal: "center" };
    });

    worksheet.getColumn("revenue").numFmt = "#,##0.00;[Red]-#,##0.00";
    worksheet.getColumn("cost").numFmt = "#,##0.00;[Red]-#,##0.00";
    worksheet.getColumn("margin").numFmt = "#,##0.00;[Red]-#,##0.00";

    worksheet.eachRow((row, rowNumber) => {
      row.height = rowNumber === 1 ? 22 : 20;
      if (rowNumber > 1) {
        row.eachCell((cell, colNumber) => {
          cell.alignment = {
            vertical: "middle",
            horizontal: colNumber >= 2 && colNumber <= 4 ? "right" : "left",
          };
          if (rowNumber % 2 === 0) {
            cell.fill = {
              type: "pattern",
              pattern: "solid",
              fgColor: { argb: "FFF8FAFF" },
            };
          }
        });
      }
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const stamp = new Date().toISOString().slice(0, 10);

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=statistics-export-${stamp}.xlsx`,
    );

    return res.status(200).send(Buffer.from(buffer));
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  getMonthlySummary,
  getCategoryBreakdown,
  getCashFlowTrend,
  buildCurrentNotifications,
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  testTelegramNotification,
  exportStatistics,
};
