const getTelegramConfig = () => {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    return null;
  }

  return { botToken };
};

const sendTelegramMessage = async (message, chatId) => {
  const config = getTelegramConfig();
  const targetChatId = chatId || process.env.TELEGRAM_CHAT_ID;

  if (!config || !targetChatId) {
    return { sent: false, skipped: true, reason: "telegram_not_configured" };
  }

  const response = await fetch(
    `https://api.telegram.org/bot${config.botToken}/sendMessage`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: targetChatId,
        text: message,
      }),
    },
  );

  if (!response.ok) {
    const payload = await response.text();
    return {
      sent: false,
      skipped: false,
      reason: "telegram_api_error",
      status: response.status,
      details: payload || response.statusText,
    };
  }

  return { sent: true, status: response.status };
};

module.exports = {
  sendTelegramMessage,
};
