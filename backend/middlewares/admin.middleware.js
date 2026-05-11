const adminMiddleware = (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        ok: false,
        message: "Not authenticated",
      });
    }

    if (req.user.role !== "ADMIN") {
      return res.status(403).json({
        ok: false,
        message: "Admin access required",
      });
    }

    return next();
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Admin verification failed",
    });
  }
};

module.exports = adminMiddleware;
