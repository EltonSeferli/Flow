const express = require("express");
const authMiddleware = require("../middlewares/auth.middleware");
const validationMiddleware = require("../middlewares/validation.middleware");
const {
  goalIdParamsSchema,
  createGoalSchema,
  updateGoalSchema,
} = require("../validations/goals.validation");
const {
  getGoals,
  getGoal,
  createGoal,
  updateGoal,
  deleteGoal,
} = require("../controllers/goals.controller");

const router = express.Router();

router.use(authMiddleware);

router.get("/", getGoals);
router.get("/:id", validationMiddleware(goalIdParamsSchema, "params"), getGoal);
router.post("/", validationMiddleware(createGoalSchema), createGoal);
router.patch(
  "/:id",
  validationMiddleware(goalIdParamsSchema, "params"),
  validationMiddleware(updateGoalSchema),
  updateGoal,
);
router.delete(
  "/:id",
  validationMiddleware(goalIdParamsSchema, "params"),
  deleteGoal,
);

module.exports = router;
