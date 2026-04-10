const express = require("express");
const {
  getAccounts,
  createAccount,
  updateAccount,
  deleteAccount,
  getAccountById,
} = require("../controllers/accounts.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const validationMiddleware = require("../middlewares/validation.middleware");
const {
  accountIdParamsSchema,
  createAccountSchema,
  updateAccountSchema,
} = require("../validations/accounts.validation");

const router = express.Router();

router.use(authMiddleware);

router.get("/", getAccounts);
router.post("/", validationMiddleware(createAccountSchema), createAccount);
router.patch(
  "/:id",
  validationMiddleware(accountIdParamsSchema, "params"),
  validationMiddleware(updateAccountSchema),
  updateAccount,
);
router.delete(
  "/:id",
  validationMiddleware(accountIdParamsSchema, "params"),
  deleteAccount,
);
router.get(
  "/:id",
  validationMiddleware(accountIdParamsSchema, "params"),
  getAccountById,
);

module.exports = router;
