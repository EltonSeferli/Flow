const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { Op } = require("sequelize");
const { User } = require("../models");
const { sendMail } = require("../utils/mailer");
const { createAuditLog } = require("../utils/auditLog");
const {
  buildTelegramConnectLink,
} = require("../services/telegramConnect.service");

const LOGIN_CODE_TTL_MS = 2 * 60 * 1000;
const PASSWORD_CHANGE_CODE_TTL_MS = 2 * 60 * 1000;
const REGISTER_CODE_TTL_MS = 2 * 60 * 1000;

const getJwtConfig = () => {
  const secret = process.env.JWT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";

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
  username: user.username || "",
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
  if (!normalized) {
    return null;
  }

  if (!/^-?\d+$/.test(normalized)) {
    throw new Error("telegram_chat_id must be a numeric Telegram chat ID");
  }

  return normalized;
};

const normalizeEmail = (email) =>
  String(email || "")
    .trim()
    .toLowerCase();

const generateSixDigitCode = () =>
  String(crypto.randomInt(0, 1000000)).padStart(6, "0");

const buildLoginCodeEmailText = (code) =>
  `Sizin Flow giris kodunuz: ${code}. Kod 2 deqiqe erzinde aktivdir.`;

const buildLoginCodeEmailHtml = (code) => `
  <div style="font-family: Arial, sans-serif; color: #111827; line-height: 1.6;">
    <h2 style="margin: 0 0 12px;">Flow giris dogrulamasi</h2>
    <p style="margin: 0 0 12px;">Hesabiniza daxil olmaq ucun asagidaki 6 reqemli kodu daxil edin:</p>
    <div style="font-size: 28px; font-weight: 700; letter-spacing: 8px; margin: 12px 0;">${code}</div>
    <p style="margin: 0; color: #4b5563;">Kod yalniz 2 deqiqe aktivdir.</p>
  </div>
`;

const buildPasswordChangeCodeEmailText = (code) =>
  `Sizin Flow sifre deyisiklik kodunuz: ${code}. Kod 2 deqiqe erzinde aktivdir.`;

const buildPasswordChangeCodeEmailHtml = (code) => `
  <div style="font-family: Arial, sans-serif; color: #111827; line-height: 1.6;">
    <h2 style="margin: 0 0 12px;">Flow sifre deyisiklik dogrulamasi</h2>
    <p style="margin: 0 0 12px;">Sifreni yenilemek ucun asagidaki 6 reqemli kodu daxil edin:</p>
    <div style="font-size: 28px; font-weight: 700; letter-spacing: 8px; margin: 12px 0;">${code}</div>
    <p style="margin: 0; color: #4b5563;">Kod yalniz 2 deqiqe aktivdir.</p>
  </div>
`;

const buildRegisterCodeEmailText = (code) =>
  `Sizin Flow qeydiyyat kodunuz: ${code}. Kod 2 deqiqe erzinde aktivdir.`;

const buildRegisterCodeEmailHtml = (code) => `
  <div style="font-family: Arial, sans-serif; color: #111827; line-height: 1.6;">
    <h2 style="margin: 0 0 12px;">Flow qeydiyyat dogrulamasi</h2>
    <p style="margin: 0 0 12px;">Hesab yaratmaq ucun asagidaki 6 reqemli kodu daxil edin:</p>
    <div style="font-size: 28px; font-weight: 700; letter-spacing: 8px; margin: 12px 0;">${code}</div>
    <p style="margin: 0; color: #4b5563;">Kod yalniz 2 deqiqe aktivdir.</p>
  </div>
`;

const isDevLoginCodeConsoleFallbackEnabled = () =>
  process.env.NODE_ENV !== "production" &&
  String(
    process.env.AUTH_LOGIN_CODE_CONSOLE_FALLBACK || "false",
  ).toLowerCase() === "true";

const sendVerificationMailWithFallback = async ({
  userEmail,
  code,
  subject,
  text,
  html,
  fallbackLabel,
}) => {
  try {
    const result = await sendMail({
      to: userEmail,
      subject,
      text,
      html,
    });

    if (result?.sent === true) {
      return { sent: true };
    }

    if (!isDevLoginCodeConsoleFallbackEnabled()) {
      return { sent: false, reason: result?.reason || "smtp_not_sent" };
    }
  } catch (mailError) {
    console.error(`${fallbackLabel} email send failed:`, mailError.message);

    if (!isDevLoginCodeConsoleFallbackEnabled()) {
      return { sent: false, reason: "smtp_error" };
    }
  }

  console.warn(
    `[AUTH_LOGIN_CODE_CONSOLE_FALLBACK] ${fallbackLabel} for ${userEmail}: ${code} (expires in 120s)`,
  );

  return { sent: true, fallback: true };
};

const USERNAME_REGEX = /^[a-zA-Z0-9_]+$/;

const register = async (req, res) => {
  try {
    const { full_name, email, password, username } = req.body;

    if (!username || String(username).trim().length < 3) {
      return res.status(400).json({
        ok: false,
        message: "Username must be at least 3 characters",
      });
    }

    const trimmedUsername = String(username).trim();

    if (!USERNAME_REGEX.test(trimmedUsername)) {
      return res.status(400).json({
        ok: false,
        message: "Username may only contain letters, numbers, and underscores",
      });
    }

    const normalizedEmail = normalizeEmail(email);

    const existingUserByUsername = await User.findOne({
      where: { username: trimmedUsername },
    });

    if (existingUserByUsername) {
      return res.status(400).json({
        ok: false,
        message: "Username already taken",
      });
    }

    const existingUser = await User.findOne({
      where: { email: normalizedEmail },
    });

    if (existingUser && existingUser.is_email_verified) {
      return res.status(409).json({
        ok: false,
        message: "User with this email already exists",
      });
    }

    const registerCode = generateSixDigitCode();
    const hashedPassword = await bcrypt.hash(password, 10);
    const registerCodeHash = await bcrypt.hash(registerCode, 10);
    const registerCodeExpiresAt = new Date(Date.now() + REGISTER_CODE_TTL_MS);

    let user;

    if (existingUser) {
      existingUser.full_name = full_name;
      existingUser.username = trimmedUsername;
      existingUser.password = hashedPassword;
      existingUser.role = existingUser.role || "USER";
      existingUser.is_email_verified = false;
      existingUser.register_code_hash = registerCodeHash;
      existingUser.register_code_expires_at = registerCodeExpiresAt;
      existingUser.register_code_attempts = 0;
      await existingUser.save();
      user = existingUser;
    } else {
      user = await User.create({
        full_name,
        username: trimmedUsername,
        email: normalizedEmail,
        password: hashedPassword,
        role: "USER",
        is_email_verified: false,
        register_code_hash: registerCodeHash,
        register_code_expires_at: registerCodeExpiresAt,
      });
    }

    const emailResult = await sendVerificationMailWithFallback({
      userEmail: user.email,
      code: registerCode,
      subject: "Flow registration verification code",
      text: buildRegisterCodeEmailText(registerCode),
      html: buildRegisterCodeEmailHtml(registerCode),
      fallbackLabel: "REGISTER_CODE",
    });

    if (emailResult?.sent !== true) {
      return res.status(503).json({
        ok: false,
        message:
          "Verification email could not be sent. Check SMTP credentials (for Gmail use App Password) and try again.",
      });
    }

    await createAuditLog({
      req,
      action: "AUTH_REGISTER_REQUESTED",
      message: `Registration code sent to ${user.email}`,
      details: {
        email: user.email,
        requires_verification: true,
      },
    });

    return res.status(200).json({
      ok: true,
      message: "Verification code sent to your email",
      data: {
        requires_verification: true,
        email: user.email,
        expires_at: registerCodeExpiresAt.toISOString(),
        expires_in_seconds: 120,
      },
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

const MAX_OTP_ATTEMPTS = 5;

const verifyRegisterCode = async (req, res) => {
  try {
    const { email, code } = req.body;
    const normalizedEmail = normalizeEmail(email);

    const user = await User.findOne({
      where: { email: normalizedEmail },
    });

    if (!user || user.is_email_verified) {
      return res.status(401).json({
        ok: false,
        message: "Invalid verification code or expired code",
      });
    }

    const isExpired =
      !user.register_code_expires_at ||
      new Date(user.register_code_expires_at).getTime() < Date.now();

    if (!user.register_code_hash || isExpired) {
      return res.status(401).json({
        ok: false,
        message: "Invalid verification code or expired code",
      });
    }

    if (Number(user.register_code_attempts || 0) >= MAX_OTP_ATTEMPTS) {
      user.register_code_hash = null;
      user.register_code_expires_at = null;
      user.register_code_attempts = 0;
      await user.save();
      return res.status(401).json({
        ok: false,
        message: "Invalid verification code or expired code",
      });
    }

    const isCodeValid = await bcrypt.compare(
      String(code || "").trim(),
      user.register_code_hash,
    );

    if (!isCodeValid) {
      user.register_code_attempts =
        Number(user.register_code_attempts || 0) + 1;
      await user.save();
      return res.status(401).json({
        ok: false,
        message: "Invalid verification code or expired code",
      });
    }

    user.is_email_verified = true;
    user.register_code_hash = null;
    user.register_code_expires_at = null;
    user.register_code_attempts = 0;
    await user.save();

    await createAuditLog({
      req,
      action: "AUTH_REGISTER_COMPLETED",
      message: `User registered successfully: ${user.email}`,
      details: {
        user_id: user.id,
        email: user.email,
      },
    });

    const auth = buildAuthResponse(user);

    return res.status(200).json({
      ok: true,
      message: "Registration completed successfully",
      data: auth,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedIdentifier = String(email || "").trim();
    const normalizedEmail = normalizeEmail(normalizedIdentifier);

    const user = await User.findOne({
      where: {
        [Op.or]: [
          { email: normalizedEmail },
          { username: normalizedIdentifier },
        ],
      },
    });

    if (!user) {
      return res.status(401).json({
        ok: false,
        message: "Invalid name/email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        ok: false,
        message: "Invalid name/email or password",
      });
    }

    if (!user.is_email_verified) {
      return res.status(403).json({
        ok: false,
        message:
          "Email is not verified yet. Please complete registration verification.",
      });
    }

    const code = generateSixDigitCode();
    const codeHash = await bcrypt.hash(code, 10);
    const expiresAt = new Date(Date.now() + LOGIN_CODE_TTL_MS);

    const emailResult = await sendVerificationMailWithFallback({
      userEmail: user.email,
      code,
      subject: "Flow login verification code",
      text: buildLoginCodeEmailText(code),
      html: buildLoginCodeEmailHtml(code),
      fallbackLabel: "OTP",
    });

    if (emailResult?.sent !== true) {
      return res.status(503).json({
        ok: false,
        message:
          "Verification email could not be sent. Check SMTP credentials (for Gmail use App Password) and try again.",
      });
    }

    await createAuditLog({
      req,
      action: "AUTH_LOGIN_REQUESTED",
      message: `Login code sent to ${user.email}`,
      details: {
        email: user.email,
      },
    });

    user.login_code_hash = codeHash;
    user.login_code_expires_at = expiresAt;
    user.login_code_attempts = 0;
    await user.save();

    return res.status(200).json({
      ok: true,
      message: "Verification code sent to your email",
      data: {
        requires_verification: true,
        email: user.email,
        expires_at: expiresAt.toISOString(),
        expires_in_seconds: 120,
      },
    });
  } catch (error) {
    const status = error.message.includes("Server auth config is missing")
      ? 500
      : 400;

    const safeMessage = String(error.message || "").includes("535-5.7.8")
      ? "Verification email could not be sent. Check SMTP credentials (for Gmail use App Password) and try again."
      : error.message;

    return res.status(status).json({
      ok: false,
      message: safeMessage,
    });
  }
};

const requestPasswordChangeCode = async (req, res) => {
  try {
    const userId = req.user?.id;
    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(404).json({
        ok: false,
        message: "User not found",
      });
    }

    const { current_password, new_password, confirm_password } = req.body;

    if (new_password !== confirm_password) {
      return res.status(400).json({
        ok: false,
        message: "confirm_password must match new_password",
      });
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      current_password,
      user.password,
    );

    if (!isCurrentPasswordValid) {
      return res.status(401).json({
        ok: false,
        message: "Current password is incorrect",
      });
    }

    const code = generateSixDigitCode();
    user.password_change_code_hash = await bcrypt.hash(code, 10);
    user.password_change_code_expires_at = new Date(
      Date.now() + PASSWORD_CHANGE_CODE_TTL_MS,
    );
    await user.save();

    const emailResult = await sendVerificationMailWithFallback({
      userEmail: user.email,
      code,
      subject: "Flow password change verification code",
      text: buildPasswordChangeCodeEmailText(code),
      html: buildPasswordChangeCodeEmailHtml(code),
      fallbackLabel: "PASSWORD_CHANGE_CODE",
    });

    if (emailResult?.sent !== true) {
      return res.status(503).json({
        ok: false,
        message:
          "Verification email could not be sent. Check SMTP credentials (for Gmail use App Password) and try again.",
      });
    }

    await createAuditLog({
      req,
      action: "AUTH_PASSWORD_CHANGE_REQUESTED",
      message: `Password change code sent to ${user.email}`,
      details: {
        user_id: user.id,
        email: user.email,
      },
    });

    return res.status(200).json({
      ok: true,
      message: "Verification code sent to your email",
      data: {
        email: user.email,
        expires_at: user.password_change_code_expires_at.toISOString(),
        expires_in_seconds: 120,
      },
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

const confirmPasswordChange = async (req, res) => {
  try {
    const userId = req.user?.id;
    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(404).json({
        ok: false,
        message: "User not found",
      });
    }

    const { current_password, new_password, confirm_password, code } = req.body;

    if (new_password !== confirm_password) {
      return res.status(400).json({
        ok: false,
        message: "confirm_password must match new_password",
      });
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      current_password,
      user.password,
    );

    if (!isCurrentPasswordValid) {
      return res.status(401).json({
        ok: false,
        message: "Current password is incorrect",
      });
    }

    const isExpired =
      !user.password_change_code_expires_at ||
      new Date(user.password_change_code_expires_at).getTime() < Date.now();

    if (!user.password_change_code_hash || isExpired) {
      return res.status(401).json({
        ok: false,
        message: "Invalid verification code or expired code",
      });
    }

    const isCodeValid = await bcrypt.compare(
      String(code || "").trim(),
      user.password_change_code_hash,
    );

    if (!isCodeValid) {
      return res.status(401).json({
        ok: false,
        message: "Invalid verification code or expired code",
      });
    }

    user.password = await bcrypt.hash(new_password, 10);
    user.password_change_code_hash = null;
    user.password_change_code_expires_at = null;
    await user.save();

    await createAuditLog({
      req,
      action: "AUTH_PASSWORD_CHANGED",
      message: `Password changed successfully: ${user.email}`,
      details: {
        user_id: user.id,
        email: user.email,
      },
    });

    return res.status(200).json({
      ok: true,
      message: "Password updated successfully",
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

const verifyLoginCode = async (req, res) => {
  try {
    const { email, code } = req.body;
    const normalizedEmail = normalizeEmail(email);
    const normalizedCode = String(code || "").trim();

    const user = await User.findOne({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return res.status(401).json({
        ok: false,
        message: "Invalid verification code or expired code",
      });
    }

    const isExpired =
      !user.login_code_expires_at ||
      new Date(user.login_code_expires_at).getTime() < Date.now();

    if (!user.login_code_hash || isExpired) {
      return res.status(401).json({
        ok: false,
        message: "Invalid verification code or expired code",
      });
    }

    if (Number(user.login_code_attempts || 0) >= MAX_OTP_ATTEMPTS) {
      user.login_code_hash = null;
      user.login_code_expires_at = null;
      user.login_code_attempts = 0;
      await user.save();
      return res.status(401).json({
        ok: false,
        message: "Invalid verification code or expired code",
      });
    }

    const isCodeValid = await bcrypt.compare(
      normalizedCode,
      user.login_code_hash,
    );
    if (!isCodeValid) {
      user.login_code_attempts = Number(user.login_code_attempts || 0) + 1;
      await user.save();
      return res.status(401).json({
        ok: false,
        message: "Invalid verification code or expired code",
      });
    }

    user.login_code_hash = null;
    user.login_code_expires_at = null;
    user.login_code_attempts = 0;
    await user.save();

    await createAuditLog({
      req,
      action: "AUTH_LOGIN_COMPLETED",
      message: `User logged in successfully: ${user.email}`,
      details: {
        user_id: user.id,
        email: user.email,
      },
    });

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
      username,
      email,
      current_password,
      new_password,
      telegram_chat_id,
      telegram_enabled,
    } = req.body;

    if (typeof full_name === "string") {
      user.full_name = full_name.trim();
    }

    if (typeof username === "string") {
      const trimmedUsername = username.trim();

      if (trimmedUsername) {
        if (!USERNAME_REGEX.test(trimmedUsername)) {
          return res.status(400).json({
            ok: false,
            message:
              "Username may only contain letters, numbers, and underscores",
          });
        }

        if (trimmedUsername !== user.username) {
          const existingUser = await User.findOne({
            where: {
              username: trimmedUsername,
              id: { [Op.ne]: user.id },
            },
          });

          if (existingUser) {
            return res.status(409).json({
              ok: false,
              message: "Username already taken",
            });
          }
        }

        user.username = trimmedUsername;
      }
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

    await createAuditLog({
      req,
      action: "PROFILE_UPDATED",
      message: `Profile updated successfully: ${user.email}`,
      details: {
        user_id: user.id,
        updated_fields: Object.keys(req.body || {}),
      },
    });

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
  verifyRegisterCode,
  login,
  verifyLoginCode,
  getMe,
  updateMe,
  requestPasswordChangeCode,
  confirmPasswordChange,
  getTelegramConnectLink,
  getTelegramConnectStatus,
};
