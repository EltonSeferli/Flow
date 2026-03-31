const express = require("express");
const {
  getRecurringPayments,
  updateRecurringStatus,
} = require("../controllers/recurring.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const validationMiddleware = require("../middlewares/validation.middleware");
const {
  recurringIdParamsSchema,
  recurringStatusBodySchema,
} = require("../validations/recurring.validation");

const router = express.Router();

router.use(authMiddleware);

router.get("/", getRecurringPayments);
router.patch(
  "/:id/status",
  validationMiddleware(recurringIdParamsSchema, "params"),
  validationMiddleware(recurringStatusBodySchema),
  updateRecurringStatus,
);

module.exports = router;
