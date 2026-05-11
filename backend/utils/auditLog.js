const { AdminSystemLog } = require("../models");

const isLoopbackIp = (ip) => {
  if (!ip) return true;
  const normalized = String(ip).trim().toLowerCase();
  return (
    normalized === "127.0.0.1" ||
    normalized === "::1" ||
    normalized === "::ffff:127.0.0.1" ||
    normalized.startsWith("::ffff:127.")
  );
};

const getRequestIp = (req) => {
  if (!req) return null;

  // Try x-forwarded-for (most common proxy header)
  const xForwardedFor = req?.headers?.["x-forwarded-for"];
  if (typeof xForwardedFor === "string" && xForwardedFor.trim()) {
    const ips = xForwardedFor.split(",").map((ip) => ip.trim());
    for (const ip of ips) {
      if (ip && !isLoopbackIp(ip)) {
        return ip;
      }
    }
  }

  // Try other common proxy headers
  const cfConnectingIp = req?.headers?.["cf-connecting-ip"];
  if (cfConnectingIp && !isLoopbackIp(cfConnectingIp)) {
    return cfConnectingIp;
  }

  const xRealIp = req?.headers?.["x-real-ip"];
  if (xRealIp && !isLoopbackIp(xRealIp)) {
    return xRealIp;
  }

  // Try req.ip (Express)
  const reqIp = req?.ip;
  if (reqIp && !isLoopbackIp(reqIp)) {
    return reqIp;
  }

  // Try socket.remoteAddress
  const socketIp = req?.socket?.remoteAddress;
  if (socketIp && !isLoopbackIp(socketIp)) {
    return socketIp;
  }

  // If all else fails, return null instead of loopback
  return null;
};

const sanitizeUserAgent = (req) => {
  const raw = req?.get?.("user-agent") || "";
  if (!raw) return null;
  return String(raw).slice(0, 512);
};

const createAuditLog = async ({
  req,
  level = "INFO",
  action,
  message,
  details = null,
}) => {
  try {
    await AdminSystemLog.create({
      actor_user_id: req?.user?.id || null,
      level,
      action,
      message,
      details,
      request_ip: getRequestIp(req),
      user_agent: sanitizeUserAgent(req),
    });
  } catch (error) {
    console.error("Audit log create failed:", error.message);
  }
};

module.exports = {
  createAuditLog,
};
