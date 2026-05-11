const Joi = require("joi");

const goalIdParamsSchema = Joi.object({
  id: Joi.string()
    .guid({ version: ["uuidv4", "uuidv5"] })
    .required(),
});

const adminGoalIdParamsSchema = Joi.object({
  userId: Joi.number().integer().positive().required(),
  id: Joi.string()
    .guid({ version: ["uuidv4", "uuidv5"] })
    .required(),
});

const createGoalSchema = Joi.object({
  title: Joi.string().trim().min(2).max(160).required(),
  description: Joi.string().trim().max(255).allow("", null),
  target_amount: Joi.number().positive().precision(2).required(),
  current_amount: Joi.number().min(0).precision(2),
}).unknown(false);

const updateGoalSchema = Joi.object({
  title: Joi.string().trim().min(2).max(160),
  description: Joi.string().trim().max(255).allow("", null),
  target_amount: Joi.number().positive().precision(2),
  current_amount: Joi.number().min(0).precision(2),
})
  .min(1)
  .unknown(false);

module.exports = {
  goalIdParamsSchema,
  adminGoalIdParamsSchema,
  createGoalSchema,
  updateGoalSchema,
};
