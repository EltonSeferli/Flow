const crypto = require("crypto");
const { Op } = require("sequelize");
const { User } = require("../models");
const { sendTelegramMessage } = require("../utils/telegram");

const TELEGRAM_LINK_EXPIRES_SECONDS = 30 * 60;
const TELEGRAM_CONNECT_CODE_LENGTH = 18;

let botUsernameCache = null;
let updateOffset = 0;
let isUpdatePollRunning = false;
let isPollingInitialized = false;

const getBotToken = () => {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    return null;
  }

  return botToken;
};

const resolveBotUsername = async () => {
  if (botUsernameCache) {
    return botUsernameCache;
  }

  const botToken = getBotToken();
  if (!botToken) {
    return null;
  }

  const response = await fetch(`https://api.telegram.org/bot${botToken}/getMe`);
  if (!response.ok) {
    return null;
  }

  const payload = await response.json().catch(() => null);
  const username = payload?.result?.username || null;
  if (username) {
    botUsernameCache = username;
  }

  return username;
};

const generateConnectCode = () => {
  const alphabet =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-";
  let code = "";

  while (code.length < TELEGRAM_CONNECT_CODE_LENGTH) {
    const randomBytes = crypto.randomBytes(TELEGRAM_CONNECT_CODE_LENGTH);

    for (const byte of randomBytes) {
      code += alphabet[byte % alphabet.length];
      if (code.length >= TELEGRAM_CONNECT_CODE_LENGTH) {
        break;
      }
    }
  }

  return code;
};

const generateUniqueConnectCode = async () => {
  let attempts = 0;

  while (attempts < 6) {
    attempts += 1;
    const candidate = generateConnectCode();

    const existing = await User.findOne({
      where: {
        telegram_connect_code: candidate,
      },
      attributes: ["id"],
    });

    if (!existing) {
      return candidate;
    }
  }

  throw new Error("Unable to generate telegram connect code");
};

const buildTelegramConnectLink = async (userId) => {
  const botUsername = await resolveBotUsername();

  if (!botUsername) {
    throw new Error("Telegram bot is not configured correctly");
  }

  const connectCode = await generateUniqueConnectCode();
  const expiresAt = new Date(Date.now() + TELEGRAM_LINK_EXPIRES_SECONDS * 1000);

  await User.update(
    {
      telegram_connect_code: connectCode,
      telegram_connect_expires_at: expiresAt,
    },
    {
      where: { id: userId },
    },
  );

  return {
    url: `https://t.me/${botUsername}?start=${encodeURIComponent(`u${connectCode}`)}`,
    expiresInSeconds: TELEGRAM_LINK_EXPIRES_SECONDS,
  };
};

const extractStartPayload = (text = "") => {
  const match = String(text)
    .trim()
    .match(/^\/start(?:@\w+)?(?:\s+(.+))?$/i);
  if (!match) {
    return null;
  }

  const payload = (match[1] || "").trim();
  return payload || null;
};

const verifyConnectPayload = async (payload) => {
  if (!payload || !payload.startsWith("u")) {
    return null;
  }

  const connectCode = payload.slice(1);
  if (!connectCode) {
    return null;
  }

  const user = await User.findOne({
    where: {
      telegram_connect_code: connectCode,
      telegram_connect_expires_at: {
        [Op.gt]: new Date(),
      },
    },
    attributes: ["id"],
  });

  if (!user?.id) {
    return null;
  }

  await User.update(
    {
      telegram_connect_code: null,
      telegram_connect_expires_at: null,
    },
    {
      where: { id: user.id },
    },
  );

  const userId = Number(user.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return null;
  }

  return userId;
};

const processTelegramMessage = async (message) => {
  const appName = "Flow";
  const chatId = message?.chat?.id;
  const text = message?.text;

  if (!chatId || !text) {
    console.log("[telegram-connect] skipped: chatId or text missing");
    return;
  }

  const startMatch = String(text)
    .trim()
    .match(/^\/start(?:@\w+)?(?:\s+(.+))?$/i);

  if (!startMatch) {
    console.log("[telegram-connect] skipped: not a /start message");
    return;
  }

  console.log("[telegram-connect] /start received", {
    chatId: String(chatId),
    rawText: text,
  });

  const payload = extractStartPayload(text);
  if (!payload) {
    console.log("[telegram-connect] /start without payload", {
      chatId: String(chatId),
    });
    await sendTelegramMessage(
      [
        `${appName} bot aktivdir.`,
        `Hesabinizi baglamaq ucun ${appName} profil sehifesinden 'Telegram-i aktiv et' duymesine yeniden basin.`,
      ].join("\n"),
      String(chatId),
    );
    return;
  }

  const userId = await verifyConnectPayload(payload);
  if (!userId) {
    console.log("[telegram-connect] invalid or expired payload", {
      chatId: String(chatId),
      payload,
    });
    await sendTelegramMessage(
      [
        "Bu baglanti linki artiq kecersizdir ve ya vaxti bitib.",
        `Zehmet olmasa ${appName} profile sehifesinden yeni 'Bota Get' linki alin.`,
      ].join("\n"),
      String(chatId),
    );
    return;
  }

  const user = await User.findByPk(userId);
  if (!user) {
    console.log("[telegram-connect] user not found for payload", {
      chatId: String(chatId),
      userId,
    });
    await sendTelegramMessage(
      `Istifadeci tapilmadi. ${appName} hesabinizla yeniden cehd edin.`,
      String(chatId),
    );
    return;
  }

  await user.update({
    telegram_chat_id: String(chatId),
    telegram_enabled: true,
  });

  console.log("[telegram-connect] user connected successfully", {
    chatId: String(chatId),
    userId,
  });

  await sendTelegramMessage(
    `${appName}: Telegram bildirisleri ugurla aktiv edildi.`,
    String(chatId),
  );
};

const pollTelegramUpdates = async () => {
  const botToken = getBotToken();
  if (!botToken) {
    return;
  }

  if (isUpdatePollRunning) {
    return;
  }

  isUpdatePollRunning = true;

  try {
    if (!isPollingInitialized) {
      await fetch(
        `https://api.telegram.org/bot${botToken}/deleteWebhook?drop_pending_updates=false`,
      );
      isPollingInitialized = true;
    }

    const query = new URLSearchParams({
      timeout: "0",
      offset: String(updateOffset),
      allowed_updates: JSON.stringify(["message"]),
    });

    const response = await fetch(
      `https://api.telegram.org/bot${botToken}/getUpdates?${query.toString()}`,
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      console.error(
        "Telegram connect polling http error:",
        response.status,
        errorText || response.statusText,
      );
      return;
    }

    const payload = await response.json().catch(() => null);
    if (!payload?.ok || !Array.isArray(payload?.result)) {
      return;
    }

    for (const update of payload.result) {
      console.log("[telegram-connect] update received", {
        updateId: update?.update_id || null,
        hasMessage: Boolean(update?.message),
      });

      if (typeof update?.update_id === "number") {
        updateOffset = Math.max(updateOffset, update.update_id + 1);
      }

      await processTelegramMessage(update?.message);
    }
  } catch (error) {
    console.error("Telegram connect polling failed:", error.message);
  } finally {
    isUpdatePollRunning = false;
  }
};

const startTelegramConnectPolling = () => {
  if (!getBotToken()) {
    return;
  }

  setInterval(() => {
    void pollTelegramUpdates();
  }, 5000);
};

module.exports = {
  buildTelegramConnectLink,
  startTelegramConnectPolling,
};
