const {
  dispatchTelegramForUser,
} = require("../services/telegramNotifications.service");

const sendPendingTelegramNotifications = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        ok: false,
        message: "Unauthorized",
      });
    }

    const result = await dispatchTelegramForUser(userId);

    return res.status(200).json({
      ok: true,
      data: result,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  sendPendingTelegramNotifications,
};
