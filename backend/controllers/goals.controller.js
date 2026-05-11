const { Goal, Transaction, RecurringPayment, Account } = require("../models");
const { createAuditLog } = require("../utils/auditLog");

const parseAmount = (value, fallback = null) => {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  const number = Number(value);
  if (!Number.isFinite(number)) {
    return null;
  }

  return Number(number.toFixed(2));
};

const toGoalResponse = (goal) => ({
  ...goal.get({ plain: true }),
  progress_percentage:
    Number(goal.target_amount) > 0
      ? Math.min(
          100,
          Math.round(
            (Number(goal.current_amount) / Number(goal.target_amount)) * 100,
          ),
        )
      : 0,
});

const buildUserGoalWhere = (req, id) => ({
  id,
  user_id: req.user.id,
});

const getGoals = async (req, res) => {
  try {
    const goals = await Goal.findAll({
      where: { user_id: req.user.id },
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      ok: true,
      data: goals.map(toGoalResponse),
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

const getGoal = async (req, res) => {
  try {
    const goal = await Goal.findOne({
      where: buildUserGoalWhere(req, req.params.id),
      include: [
        {
          model: Transaction,
          as: "transactions",
          include: [
            { model: Account, as: "fromAccount" },
            { model: Account, as: "toAccount" },
          ],
          order: [["transaction_date", "DESC"]],
        },
        {
          model: RecurringPayment,
          as: "recurringPayments",
          include: [{ model: Account, as: "account" }],
          order: [["due_date", "DESC"]],
        },
      ],
    });

    if (!goal) {
      return res.status(404).json({
        ok: false,
        message: "goal not found",
      });
    }

    const goalData = toGoalResponse(goal);

    return res.status(200).json({
      ok: true,
      data: {
        ...goalData,
        transactions: (goal.transactions || []).map((transaction) => ({
          id: transaction.id,
          amount: transaction.amount,
          type: transaction.type,
          description: transaction.description,
          transaction_date: transaction.transaction_date,
          category_id: transaction.category_id,
          fromAccount: transaction.fromAccount,
          toAccount: transaction.toAccount,
        })),
        recurringPayments: (goal.recurringPayments || []).map(
          (recurringPayment) => ({
            id: recurringPayment.id,
            title: recurringPayment.title,
            amount: recurringPayment.amount,
            due_date: recurringPayment.due_date,
            status: recurringPayment.status,
            frequency: recurringPayment.frequency,
            account: recurringPayment.account,
          }),
        ),
      },
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

const createGoal = async (req, res) => {
  try {
    const targetAmount = parseAmount(req.body.target_amount);
    const currentAmount = parseAmount(req.body.current_amount, 0);

    if (!targetAmount || targetAmount <= 0) {
      return res.status(400).json({
        ok: false,
        message: "target_amount must be a positive number",
      });
    }

    if (currentAmount === null || currentAmount < 0) {
      return res.status(400).json({
        ok: false,
        message: "current_amount must be zero or a positive number",
      });
    }

    if (currentAmount > targetAmount) {
      return res.status(400).json({
        ok: false,
        message: "current_amount cannot be greater than target_amount",
      });
    }

    const goal = await Goal.create({
      title: req.body.title.trim(),
      description: req.body.description?.trim() || null,
      target_amount: targetAmount,
      current_amount: currentAmount,
      user_id: req.user.id,
    });

    await createAuditLog({
      req,
      action: "GOAL_CREATED",
      message: `Goal created: ${goal.title}`,
      details: {
        goal_id: goal.id,
        title: goal.title,
        target_amount: goal.target_amount,
        current_amount: goal.current_amount,
      },
    });

    return res.status(201).json({
      ok: true,
      data: toGoalResponse(goal),
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

const updateGoal = async (req, res) => {
  try {
    const goal = await Goal.findOne({
      where: buildUserGoalWhere(req, req.params.id),
    });

    if (!goal) {
      return res.status(404).json({
        ok: false,
        message: "goal not found",
      });
    }

    if (req.body.title !== undefined) {
      goal.title = req.body.title.trim();
    }

    if (req.body.description !== undefined) {
      goal.description = req.body.description?.trim() || null;
    }

    if (req.body.target_amount !== undefined) {
      const targetAmount = parseAmount(req.body.target_amount);
      if (!targetAmount || targetAmount <= 0) {
        return res.status(400).json({
          ok: false,
          message: "target_amount must be a positive number",
        });
      }

      goal.target_amount = targetAmount;
    }

    if (req.body.current_amount !== undefined) {
      const currentAmount = parseAmount(req.body.current_amount);
      if (currentAmount === null || currentAmount < 0) {
        return res.status(400).json({
          ok: false,
          message: "current_amount must be zero or a positive number",
        });
      }

      goal.current_amount = currentAmount;
    }

    if (Number(goal.current_amount) > Number(goal.target_amount)) {
      return res.status(400).json({
        ok: false,
        message: "current_amount cannot be greater than target_amount",
      });
    }

    await goal.save();

    await createAuditLog({
      req,
      action: "GOAL_UPDATED",
      message: `Goal updated: ${goal.title}`,
      details: {
        goal_id: goal.id,
        updated_fields: Object.keys(req.body || {}),
      },
    });

    return res.status(200).json({
      ok: true,
      data: toGoalResponse(goal),
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

const deleteGoal = async (req, res) => {
  try {
    const goal = await Goal.findOne({
      where: buildUserGoalWhere(req, req.params.id),
    });

    if (!goal) {
      return res.status(404).json({
        ok: false,
        message: "goal not found",
      });
    }

    await goal.destroy();

    await createAuditLog({
      req,
      action: "GOAL_DELETED",
      message: `Goal deleted: ${goal.title}`,
      details: {
        goal_id: goal.id,
        title: goal.title,
      },
    });

    return res.status(200).json({
      ok: true,
      data: { id: goal.id },
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

module.exports = {
  getGoals,
  getGoal,
  createGoal,
  updateGoal,
  deleteGoal,
};
