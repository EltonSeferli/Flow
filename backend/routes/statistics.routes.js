const express = require("express");
const {
  getMonthlySummary,
  getCategoryBreakdown,
  getCashFlowTrend,
} = require("../controllers/statistics.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const validationMiddleware = require("../middlewares/validation.middleware");
const {
  categoryBreakdownQuerySchema,
} = require("../validations/statistics.validation");

const router = express.Router();

router.use(authMiddleware);

router.get("/monthly-summary", getMonthlySummary);
router.get("/cash-flow-trend", getCashFlowTrend);
router.get(
  "/category-breakdown",
  validationMiddleware(categoryBreakdownQuerySchema, "query"),
  getCategoryBreakdown,
);

module.exports = router;
