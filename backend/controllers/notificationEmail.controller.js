const { Op } = require("sequelize");
const { User, RecurringPayment, Account, Notification } = require("../models");
const { sendMail } = require("../utils/mailer");
const {
  PLANNED_PAYMENT_NOTIFICATION_TYPES,
  buildPlannedPaymentNotificationDefs,
  buildNotificationEmailSubject,
  buildNotificationEmailHtml,
} = require("../services/plannedPaymentNotifications.service");

const upsertGeneratedNotification = async (userId, notification) => {
  const existing = await Notification.findOne({
    where: {
      user_id: userId,
      notification_key: notification.notification_key,
    },
  });

  if (existing) {
    await existing.update({
      type: notification.type,
      title: notification.title,
      message: notification.message,
      severity: notification.severity,
      metadata: notification.metadata || null,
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

const sendPlannedPaymentEmails = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        ok: false,
        message: "Unauthorized",
      });
    }

    const user = await User.findByPk(userId, {
      attributes: ["id", "full_name", "email"],
    });

    if (!user?.email) {
      return res.status(400).json({
        ok: false,
        message: "User email not found",
      });
    }

    const recurringPayments = await RecurringPayment.findAll({
      where: { user_id: userId },
      include: [{ model: Account, as: "account" }],
      order: [["due_date", "ASC"]],
    });

    const plannedNotifications = buildPlannedPaymentNotificationDefs({
      recurringPayments,
      today: new Date(),
    });

    for (const notificationDef of plannedNotifications) {
      await upsertGeneratedNotification(userId, notificationDef);
    }

    const notificationsToDeliver = await Notification.findAll({
      where: {
        user_id: userId,
        type: { [Op.in]: Array.from(PLANNED_PAYMENT_NOTIFICATION_TYPES) },
        email_sent_at: null,
      },
      order: [["createdAt", "ASC"]],
    });

    let emailSentCount = 0;

    for (const notification of notificationsToDeliver) {
      try {
        await sendMail({
          to: user.email,
          subject: buildNotificationEmailSubject(notification.type),
          text: notification.message,
          html: buildNotificationEmailHtml(
            user.full_name,
            notification.message,
          ),
        });

        await notification.update({
          email_sent_at: new Date(),
        });
        emailSentCount += 1;
      } catch (emailError) {
        console.error("Planned payment email send failed:", emailError.message);
      }
    }

    return res.status(200).json({
      ok: true,
      data: {
        emailSentCount,
      },
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  sendPlannedPaymentEmails,
};
