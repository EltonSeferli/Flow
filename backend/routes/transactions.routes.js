const express = require("express");
const {
  getTransactions,
  exportTransactions,
  createTransaction,
} = require("../controllers/transactions.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const validationMiddleware = require("../middlewares/validation.middleware");
const {
  createTransactionSchema,
  getTransactionsQuerySchema,
  exportTransactionsQuerySchema,
} = require("../validations/transactions.validation");

const router = express.Router();

router.use(authMiddleware);

router.get(
  "/",
  validationMiddleware(getTransactionsQuerySchema, "query"),
  getTransactions,
);
router.get(
  "/export",
  validationMiddleware(exportTransactionsQuerySchema, "query"),
  exportTransactions,
);
router.post(
  "/",
  validationMiddleware(createTransactionSchema),
  createTransaction,
);

module.exports = router;
