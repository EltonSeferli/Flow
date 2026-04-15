const nodemailer = require("nodemailer");

let cachedTransporter = null;

const parsePort = (value, fallback) => {
  const port = Number(value);
  return Number.isFinite(port) ? port : fallback;
};

const getMailerConfig = () => {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return {
    host,
    port: parsePort(process.env.SMTP_PORT, 587),
    secure: String(process.env.SMTP_SECURE || "false").toLowerCase() === "true",
    auth: {
      user,
      pass,
    },
    from: process.env.SMTP_FROM || user,
  };
};

const getTransporter = () => {
  if (cachedTransporter) {
    return cachedTransporter;
  }

  const config = getMailerConfig();
  if (!config) {
    return null;
  }

  cachedTransporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: config.auth,
  });

  return cachedTransporter;
};

const sendMail = async ({ to, subject, text, html }) => {
  const transporter = getTransporter();
  const config = getMailerConfig();

  if (!transporter || !config) {
    return { sent: false, skipped: true, reason: "smtp_not_configured" };
  }

  await transporter.sendMail({
    from: config.from,
    to,
    subject,
    text,
    html,
  });

  return { sent: true };
};

module.exports = {
  sendMail,
};
