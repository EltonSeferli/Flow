const Joi = require("joi");

const createTransactionSchema = Joi.object({
  amount: Joi.number().positive().precision(2).required(),
  type: Joi.string().valid("INCOME", "EXPENSE", "TRANSFER").required(),
  category_id: Joi.string()
    .guid({ version: ["uuidv4", "uuidv5"] })
    .optional(),
  goal_id: Joi.string()
    .guid({ version: ["uuidv4", "uuidv5"] })
    .optional(),
  from_account_id: Joi.number().integer().positive().optional(),
  to_account_id: Joi.number().integer().positive().optional(),
  description: Joi.string().max(500).allow("", null).optional(),
  transaction_date: Joi.date().optional(),
})
  .custom((value, helpers) => {
    if (value.type === "INCOME" && !value.to_account_id) {
      return helpers.error("any.custom", {
        message: "to_account_id is required for INCOME",
      });
    }

    if (value.type === "EXPENSE" && !value.from_account_id) {
      return helpers.error("any.custom", {
        message: "from_account_id is required for EXPENSE",
      });
    }

    if (
      value.type === "TRANSFER" &&
      (!value.from_account_id || !value.to_account_id)
    ) {
      return helpers.error("any.custom", {
        message: "from_account_id and to_account_id are required for TRANSFER",
      });
    }

    if (value.type !== "EXPENSE" && value.goal_id) {
      return helpers.error("any.custom", {
        message: "goal_id is only allowed for EXPENSE transactions",
      });
    }

    return value;
  }, "transaction type account rules")
  .messages({
    "any.custom": "{{#message}}",
  });

const getTransactionsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  type: Joi.string().valid("INCOME", "EXPENSE", "TRANSFER").optional(),
  category_id: Joi.string()
    .guid({ version: ["uuidv4", "uuidv5"] })
    .optional(),
  account_id: Joi.number().integer().positive().optional(),
});

const exportTransactionsQuerySchema = Joi.object({
  type: Joi.string().valid("INCOME", "EXPENSE", "TRANSFER").optional(),
  category_id: Joi.string()
    .guid({ version: ["uuidv4", "uuidv5"] })
    .optional(),
  account_id: Joi.number().integer().positive().optional(),
});

module.exports = {
  createTransactionSchema,
  getTransactionsQuerySchema,
  exportTransactionsQuerySchema,
};
