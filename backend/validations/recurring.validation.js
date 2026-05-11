const Joi = require("joi");

const recurringIdParamsSchema = Joi.object({
  userId: Joi.number().integer().positive().required(),
  id: Joi.string()
    .guid({ version: ["uuidv4", "uuidv5"] })
    .required(),
});

const recurringStatusBodySchema = Joi.object({
  status: Joi.string().valid("COMPLETED", "CANCELLED").required(),
});

const createRecurringPaymentSchema = Joi.object({
  title: Joi.string().trim().min(2).max(120).required(),
  amount: Joi.number().positive().precision(2).required(),
  due_date: Joi.date().iso().required(),
  account_id: Joi.number().integer().positive().required(),
  goal_id: Joi.string()
    .guid({ version: ["uuidv4", "uuidv5"] })
    .optional(),
  frequency: Joi.string().valid("MONTHLY", "ONE_TIME").required(),
});

const updateRecurringPaymentSchema = Joi.object({
  title: Joi.string().trim().min(2).max(120),
  amount: Joi.number().positive().precision(2),
  due_date: Joi.date().iso(),
  account_id: Joi.number().integer().positive(),
  goal_id: Joi.string()
    .guid({ version: ["uuidv4", "uuidv5"] })
    .allow(null),
  frequency: Joi.string().valid("MONTHLY", "ONE_TIME"),
}).min(1);

module.exports = {
  recurringIdParamsSchema,
  recurringStatusBodySchema,
  createRecurringPaymentSchema,
  updateRecurringPaymentSchema,
};
