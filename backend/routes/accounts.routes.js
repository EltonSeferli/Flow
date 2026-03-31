const express = require("express");
const {
  getAccounts,
  createAccount,
  getAccountById,
} = require("../controllers/accounts.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const validationMiddleware = require("../middlewares/validation.middleware");
const {
  accountIdParamsSchema,
  createAccountSchema,
} = require("../validations/accounts.validation");

const router = express.Router();

router.use(authMiddleware);

router.get("/", getAccounts);
router.post("/", validationMiddleware(createAccountSchema), createAccount);
router.get(
  "/:id",
  validationMiddleware(accountIdParamsSchema, "params"),
  getAccountById,
);

module.exports = router;
