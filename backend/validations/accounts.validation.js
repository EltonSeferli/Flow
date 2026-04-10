const Joi = require("joi");

const accountIdParamsSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const createAccountSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  type: Joi.string().valid("CASH", "BANK", "CREDIT").required(),
  balance: Joi.number().precision(2).optional(),
  currency: Joi.string().trim().length(3).uppercase().optional(),
});

const updateAccountSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).optional(),
  type: Joi.string().valid("CASH", "BANK", "CREDIT").optional(),
  balance: Joi.number().precision(2).optional(),
  currency: Joi.string().trim().length(3).uppercase().optional(),
}).min(1);

module.exports = {
  accountIdParamsSchema,
  createAccountSchema,
  updateAccountSchema,
};
