const express = require("express");
const { register, login } = require("../controllers/auth.controller");
const validationMiddleware = require("../middlewares/validation.middleware");
const {
  registerSchema,
  loginSchema,
} = require("../validations/auth.validation");

const router = express.Router();

router.post("/register", validationMiddleware(registerSchema), register);
router.post("/login", validationMiddleware(loginSchema), login);

module.exports = router;
