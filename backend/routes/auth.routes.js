const express = require("express");
const {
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
} = require("../controllers/auth.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const validationMiddleware = require("../middlewares/validation.middleware");
const {
  registerSchema,
  loginSchema,
  verifyLoginCodeSchema,
  verifyRegisterCodeSchema,
  requestPasswordChangeCodeSchema,
  confirmPasswordChangeSchema,
  updateProfileSchema,
} = require("../validations/auth.validation");

const router = express.Router();

router.post("/register", validationMiddleware(registerSchema), register);
router.post(
  "/register/verify",
  validationMiddleware(verifyRegisterCodeSchema),
  verifyRegisterCode,
);
router.post("/login", validationMiddleware(loginSchema), login);
router.post(
  "/login/verify",
  validationMiddleware(verifyLoginCodeSchema),
  verifyLoginCode,
);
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
router.post(
  "/me/password/request-code",
  authMiddleware,
  validationMiddleware(requestPasswordChangeCodeSchema),
  requestPasswordChangeCode,
);
router.post(
  "/me/password/confirm",
  authMiddleware,
  validationMiddleware(confirmPasswordChangeSchema),
  confirmPasswordChange,
);

module.exports = router;
