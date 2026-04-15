const express = require("express");
const {
  getMonthlySummary,
  getCategoryBreakdown,
  getCashFlowTrend,
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  testTelegramNotification,
  exportStatistics,
} = require("../controllers/statistics.controller");
const {
  sendPlannedPaymentEmails,
} = require("../controllers/notificationEmail.controller");
const {
  sendPendingTelegramNotifications,
} = require("../controllers/notificationTelegram.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const validationMiddleware = require("../middlewares/validation.middleware");
const {
  categoryBreakdownQuerySchema,
} = require("../validations/statistics.validation");

const router = express.Router();

router.use(authMiddleware);

router.get("/monthly-summary", getMonthlySummary);
router.get("/cash-flow-trend", getCashFlowTrend);
router.get("/notifications", getNotifications);
router.post("/notifications/telegram", sendPendingTelegramNotifications);
router.post("/notifications/test-telegram", testTelegramNotification);
router.patch("/notifications/read-all", markAllNotificationsAsRead);
router.patch("/notifications/:id/read", markNotificationAsRead);
router.get("/export", exportStatistics);
router.post("/notifications/planned-payments/email", sendPlannedPaymentEmails);
router.get(
  "/category-breakdown",
  validationMiddleware(categoryBreakdownQuerySchema, "query"),
  getCategoryBreakdown,
);

module.exports = router;
