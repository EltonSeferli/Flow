const Joi = require("joi");

const categoryBreakdownQuerySchema = Joi.object({
  type: Joi.string().valid("INCOME", "EXPENSE").optional(),
});

module.exports = {
  categoryBreakdownQuerySchema,
};
