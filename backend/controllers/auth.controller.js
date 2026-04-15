const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { Op } = require("sequelize");
const { User } = require("../models");
const {
  buildTelegramConnectLink,
} = require("../services/telegramConnect.service");

const getJwtConfig = () => {
  const secret = process.env.JWT_SECRET || process.env.JWT_SECURITY;
  const expiresIn =
    process.env.JWT_EXPIRES_IN || process.env.JWT_EXPIRE || "7d";

  if (!secret) {
    throw new Error(
      "Server auth config is missing. Set JWT_SECRET in backend .env and restart server.",
    );
  }

  return { secret, expiresIn };
};

const buildAuthResponse = (user) => {
  const { secret, expiresIn } = getJwtConfig();

  const payload = {
    id: user.id,
    email: user.email,
    role: user.role,
  };

  const token = jwt.sign(payload, secret, { expiresIn });

  return {
    token,
    user: {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      telegram_chat_id: user.telegram_chat_id || null,
      telegram_enabled: Boolean(user.telegram_enabled),
    },
  };
};

const buildPublicUser = (user) => ({
  id: user.id,
  full_name: user.full_name,
  email: user.email,
  role: user.role,
  telegram_chat_id: user.telegram_chat_id || null,
  telegram_enabled: Boolean(user.telegram_enabled),
});

const normalizeTelegramChatId = (value) => {
  if (value === null || value === undefined) {
    return null;
  }

  const normalized = String(value).trim();
  return normalized || null;
};

const register = async (req, res) => {
  try {
    const { full_name, email, password } = req.body;

    const existingUser = await User.findOne({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      return res.status(409).json({
        ok: false,
        message: "User with this email already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      full_name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: "USER",
    });

    const auth = buildAuthResponse(user);

    return res.status(201).json({
      ok: true,
      message: "User registered successfully",
      data: auth,
    });
  } catch (error) {
    const status = error.message.includes("Server auth config is missing")
      ? 500
      : 400;

    return res.status(status).json({
      ok: false,
      message: error.message,
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      return res.status(401).json({
        ok: false,
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        ok: false,
        message: "Invalid email or password",
      });
    }

    const auth = buildAuthResponse(user);

    return res.status(200).json({
      ok: true,
      message: "Login successful",
      data: auth,
    });
  } catch (error) {
    const status = error.message.includes("Server auth config is missing")
      ? 500
      : 400;

    return res.status(status).json({
      ok: false,
      message: error.message,
    });
  }
};

const getMe = async (req, res) => {
  try {
    const userId = req.user?.id;
    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(404).json({
        ok: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      ok: true,
      data: buildPublicUser(user),
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

const updateMe = async (req, res) => {
  try {
    const userId = req.user?.id;
    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(404).json({
        ok: false,
        message: "User not found",
      });
    }

    const {
      full_name,
      email,
      current_password,
      new_password,
      telegram_chat_id,
      telegram_enabled,
    } = req.body;

    if (typeof full_name === "string") {
      user.full_name = full_name.trim();
    }

    if (typeof email === "string") {
      const normalizedEmail = email.toLowerCase().trim();

      if (normalizedEmail !== user.email) {
        const existingUser = await User.findOne({
          where: {
            email: normalizedEmail,
            id: { [Op.ne]: user.id },
          },
        });

        if (existingUser) {
          return res.status(409).json({
            ok: false,
            message: "User with this email already exists",
          });
        }
      }

      user.email = normalizedEmail;
    }

    if (typeof new_password === "string") {
      const isPasswordValid = await bcrypt.compare(
        current_password,
        user.password,
      );

      if (!isPasswordValid) {
        return res.status(401).json({
          ok: false,
          message: "Current password is incorrect",
        });
      }

      user.password = await bcrypt.hash(new_password, 10);
    }

    if (telegram_chat_id !== undefined) {
      user.telegram_chat_id = normalizeTelegramChatId(telegram_chat_id);
    }

    if (typeof telegram_enabled === "boolean") {
      user.telegram_enabled = telegram_enabled;
    }

    if (user.telegram_enabled && !user.telegram_chat_id) {
      return res.status(400).json({
        ok: false,
        message: "Telegram chat id is required when Telegram is enabled",
      });
    }

    await user.save();

    return res.status(200).json({
      ok: true,
      message: "Profile updated successfully",
      data: buildPublicUser(user),
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

const getTelegramConnectLink = async (req, res) => {
  try {
    const userId = req.user?.id;
    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(404).json({
        ok: false,
        message: "User not found",
      });
    }

    const { url, expiresInSeconds } = await buildTelegramConnectLink(user.id);

    return res.status(200).json({
      ok: true,
      data: {
        url,
        expiresInSeconds,
      },
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

const getTelegramConnectStatus = async (req, res) => {
  try {
    const userId = req.user?.id;
    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(404).json({
        ok: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      ok: true,
      data: {
        connected: Boolean(user.telegram_enabled && user.telegram_chat_id),
        telegram_enabled: Boolean(user.telegram_enabled),
        telegram_chat_id: user.telegram_chat_id || null,
      },
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateMe,
  getTelegramConnectLink,
  getTelegramConnectStatus,
};
