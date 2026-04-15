const express = require("express");
const {
  register,
  login,
  getMe,
  updateMe,
  getTelegramConnectLink,
  getTelegramConnectStatus,
} = require("../controllers/auth.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const validationMiddleware = require("../middlewares/validation.middleware");
const {
  registerSchema,
  loginSchema,
  updateProfileSchema,
} = require("../validations/auth.validation");

const router = express.Router();

router.post("/register", validationMiddleware(registerSchema), register);
router.post("/login", validationMiddleware(loginSchema), login);
router.get("/me", authMiddleware, getMe);
router.get(
  "/telegram/connect-status",
  authMiddleware,
  getTelegramConnectStatus,
);
router.post("/telegram/connect-link", authMiddleware, getTelegramConnectLink);
router.patch(
  "/me",
  authMiddleware,
  validationMiddleware(updateProfileSchema),
  updateMe,
);

module.exports = router;
