const express = require("express");
const {
  createRecurringPayment,
  getRecurringPayments,
  exportRecurringPayments,
  updateRecurringStatus,
  updateRecurringPayment,
  deleteRecurringPayment,
} = require("../controllers/recurring.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const validationMiddleware = require("../middlewares/validation.middleware");
const {
  createRecurringPaymentSchema,
  recurringIdParamsSchema,
  recurringStatusBodySchema,
  updateRecurringPaymentSchema,
} = require("../validations/recurring.validation");

const router = express.Router();

router.use(authMiddleware);

router.get("/", getRecurringPayments);
router.get("/export", exportRecurringPayments);
router.post(
  "/",
  validationMiddleware(createRecurringPaymentSchema),
  createRecurringPayment,
);
router.patch(
  "/:id",
  validationMiddleware(recurringIdParamsSchema, "params"),
  validationMiddleware(updateRecurringPaymentSchema),
  updateRecurringPayment,
);
router.patch(
  "/:id/status",
  validationMiddleware(recurringIdParamsSchema, "params"),
  validationMiddleware(recurringStatusBodySchema),
  updateRecurringStatus,
);
router.delete(
  "/:id",
  validationMiddleware(recurringIdParamsSchema, "params"),
  deleteRecurringPayment,
);

module.exports = router;
