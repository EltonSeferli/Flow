const Joi = require("joi");

const registerSchema = Joi.object({
  full_name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().trim().email().required(),
  password: Joi.string().min(6).max(64).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().trim().email().required(),
  password: Joi.string().required(),
});

const updateProfileSchema = Joi.object({
  full_name: Joi.string().trim().min(2).max(100),
  email: Joi.string().trim().email(),
  current_password: Joi.string().min(6).max(64),
  new_password: Joi.string().min(6).max(64),
  telegram_enabled: Joi.boolean(),
  telegram_chat_id: Joi.alternatives().try(
    Joi.string().trim().max(64),
    Joi.valid(null),
  ),
})
  .min(1)
  .custom((value, helpers) => {
    if (value.new_password && !value.current_password) {
      return helpers.error("any.custom", {
        message: "current_password is required when new_password is provided",
      });
    }

    return value;
  })
  .messages({
    "any.custom": "{{#message}}",
  });

module.exports = {
  registerSchema,
  loginSchema,
  updateProfileSchema,
};
