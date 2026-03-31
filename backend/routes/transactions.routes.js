const express = require("express");
const {
  getTransactions,
  createTransaction,
} = require("../controllers/transactions.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const validationMiddleware = require("../middlewares/validation.middleware");
const {
  createTransactionSchema,
} = require("../validations/transactions.validation");

const router = express.Router();

router.use(authMiddleware);

router.get("/", getTransactions);
router.post(
  "/",
  validationMiddleware(createTransactionSchema),
  createTransaction,
);

module.exports = router;
