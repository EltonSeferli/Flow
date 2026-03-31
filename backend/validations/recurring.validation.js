const Joi = require("joi");

const recurringIdParamsSchema = Joi.object({
  id: Joi.string()
    .guid({ version: ["uuidv4", "uuidv5"] })
    .required(),
});

const recurringStatusBodySchema = Joi.object({
  status: Joi.string().valid("COMPLETED", "CANCELLED").required(),
});

module.exports = {
  recurringIdParamsSchema,
  recurringStatusBodySchema,
};
