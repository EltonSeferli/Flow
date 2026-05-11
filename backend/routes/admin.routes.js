const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const adminMiddleware = require("../middlewares/admin.middleware");
const adminController = require("../controllers/admin.controller");
const validationMiddleware = require("../middlewares/validation.middleware");
const {
  recurringIdParamsSchema,
  recurringStatusBodySchema,
  updateRecurringPaymentSchema,
} = require("../validations/recurring.validation");
const {
  adminGoalIdParamsSchema,
  createGoalSchema,
  updateGoalSchema,
} = require("../validations/goals.validation");
const currenciesController = require("../controllers/currencies.controller");
const categoriesController = require("../controllers/categories.controller");

// All admin routes require authentication and admin role
router.use(authMiddleware);
router.use(adminMiddleware);

// Dashboard
router.get("/dashboard/stats", adminController.getDashboardStats);
router.get("/activity", adminController.getSystemActivity);
router.get("/system/logs", adminController.getSystemLogs);
router.get("/system/logs/:logId", adminController.getSystemLogById);
router.post(
  "/system/telegram/broadcast",
  adminController.broadcastTelegramMessage,
);

// Users management
router.get("/users", adminController.getAllUsers);
router.post("/users", adminController.createUser);
router.get("/users/:userId", adminController.getUserDetails);
router.put("/users/:userId/role", adminController.updateUserRole);
router.delete("/users/:userId", adminController.deleteUser);
router.put("/users/:userId", adminController.updateUser);

// User Financial Data
router.get("/users/:userId/transactions", adminController.getUserTransactions);
router.get(
  "/users/:userId/recurring-payments",
  adminController.getUserRecurringPayments,
);
router.put(
  "/users/:userId/recurring-payments/:id",
  validationMiddleware(recurringIdParamsSchema, "params"),
  validationMiddleware(updateRecurringPaymentSchema),
  adminController.updateUserRecurringPayment,
);
router.put(
  "/users/:userId/recurring-payments/:id/status",
  validationMiddleware(recurringIdParamsSchema, "params"),
  validationMiddleware(recurringStatusBodySchema),
  adminController.updateUserRecurringStatus,
);
router.delete(
  "/users/:userId/recurring-payments/:id",
  validationMiddleware(recurringIdParamsSchema, "params"),
  adminController.deleteUserRecurringPayment,
);
router.get("/users/:userId/goals", adminController.getUserGoals);
router.post(
  "/users/:userId/goals",
  validationMiddleware(createGoalSchema),
  adminController.createUserGoal,
);
router.put(
  "/users/:userId/goals/:id",
  validationMiddleware(adminGoalIdParamsSchema, "params"),
  validationMiddleware(updateGoalSchema),
  adminController.updateUserGoal,
);
router.delete(
  "/users/:userId/goals/:id",
  validationMiddleware(adminGoalIdParamsSchema, "params"),
  adminController.deleteUserGoal,
);

// Accounts management
router.get("/accounts", adminController.getAllAccounts);
router.put("/accounts/:accountId", adminController.updateAccount);
router.delete("/accounts/:accountId", adminController.deleteAccount);

// Currencies (admin)
router.get("/currencies", currenciesController.getCurrencies);
router.get("/currencies/popular", currenciesController.getPopularCurrencies);
router.post(
  "/currencies/fetch-from-api",
  currenciesController.adminFetchCurrenciesFromApi,
);
router.put("/currencies/:code", currenciesController.adminUpdateCurrency);

// Categories (admin)
router.get("/categories", categoriesController.getAdminCategories);
router.post("/categories", categoriesController.createCategory);
router.put("/categories/:id", categoriesController.updateCategory);
router.delete("/categories/:id", categoriesController.deleteCategory);

module.exports = router;
