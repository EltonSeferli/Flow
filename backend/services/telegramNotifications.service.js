const { Op } = require("sequelize");
const { User, Notification } = require("../models");
const { sendTelegramMessage } = require("../utils/telegram");
const {
  buildNotificationTelegramText,
} = require("./plannedPaymentNotifications.service");

// Prevent concurrent dispatches for the same user in this process.
const activeUserDispatches = new Set();

const dispatchTelegramForUser = async (userId) => {
  const lockKey = String(userId);
  if (activeUserDispatches.has(lockKey)) {
    return {
      telegramSentCount: 0,
      skipped: true,
      reason: "dispatch_in_progress",
    };
  }

  activeUserDispatches.add(lockKey);

  try {
    const user = await User.findByPk(userId, {
      attributes: ["id", "telegram_enabled", "telegram_chat_id"],
    });

    if (!user) {
      return {
        telegramSentCount: 0,
        skipped: true,
        reason: "user_not_found",
      };
    }

    if (!user.telegram_enabled) {
      return {
        telegramSentCount: 0,
        skipped: true,
        reason: "telegram_disabled",
      };
    }

    if (!user.telegram_chat_id) {
      return {
        telegramSentCount: 0,
        skipped: true,
        reason: "telegram_chat_not_configured",
      };
    }

    const pendingNotifications = await Notification.findAll({
      where: {
        user_id: userId,
        telegram_sent_at: { [Op.is]: null },
      },
      order: [["createdAt", "ASC"]],
      limit: 100,
    });

    let telegramSentCount = 0;

    for (const notification of pendingNotifications) {
      const telegramResult = await sendTelegramMessage(
        buildNotificationTelegramText(notification),
        user.telegram_chat_id,
      );

      if (!telegramResult.sent) {
        console.error("Notification telegram send failed:", {
          notificationKey: notification.notification_key,
          reason: telegramResult.reason,
          status: telegramResult.status,
          details: telegramResult.details,
        });
        continue;
      }

      await notification.update({
        telegram_sent_at: new Date(),
      });
      telegramSentCount += 1;
    }

    return { telegramSentCount, skipped: false };
  } finally {
    activeUserDispatches.delete(lockKey);
  }
};

const dispatchTelegramForAllUsers = async () => {
  const users = await User.findAll({
    attributes: ["id"],
    order: [["id", "ASC"]],
  });

  let totalSent = 0;

  for (const user of users) {
    const { telegramSentCount } = await dispatchTelegramForUser(user.id);
    totalSent += telegramSentCount;
  }

  return {
    userCount: users.length,
    totalSent,
  };
};

module.exports = {
  dispatchTelegramForUser,
  dispatchTelegramForAllUsers,
};
