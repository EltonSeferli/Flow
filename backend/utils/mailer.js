const nodemailer = require("nodemailer");

let cachedTransporter = null;

const parsePort = (value, fallback) => {
  const port = Number(value);
  return Number.isFinite(port) ? port : fallback;
};

const getMailerConfig = () => {
  const host = String(process.env.SMTP_HOST || "").trim();
  const user = String(process.env.SMTP_USER || "").trim();
  let pass = String(process.env.SMTP_PASS || "").trim();

  if (!host || !user || !pass) {
    return null;
  }

  // Gmail app passwords are commonly copied with spaces every 4 chars.
  if (host.toLowerCase().includes("gmail")) {
    pass = pass.replace(/\s+/g, "");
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
