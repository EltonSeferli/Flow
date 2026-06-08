const Joi = require("joi");

const registerSchema = Joi.object({
  full_name: Joi.string().trim().min(2).max(100).required(),
  username: Joi.string()
    .trim()
    .min(3)
    .max(64)
    .pattern(/^[a-zA-Z0-9_]+$/)
    .required(),
  email: Joi.string().trim().email().required(),
  password: Joi.string().min(6).max(64).required(),
});

const loginSchema = Joi.object({
  email: Joi.alternatives()
    .try(
      Joi.string().trim().email(),
      Joi.string()
        .trim()
        .min(3)
        .max(64)
        .pattern(/^[a-zA-Z0-9_]+$/),
    )
    .required(),
  password: Joi.string().required(),
});

const verifyLoginCodeSchema = Joi.object({
  email: Joi.string().trim().email().required(),
  code: Joi.string()
    .trim()
    .length(6)
    .pattern(/^\d{6}$/)
    .required(),
});

const verifyRegisterCodeSchema = Joi.object({
  email: Joi.string().trim().email().required(),
  code: Joi.string()
    .trim()
    .length(6)
    .pattern(/^\d{6}$/)
    .required(),
});

const requestPasswordChangeCodeSchema = Joi.object({
  current_password: Joi.string().min(6).max(64).required(),
  new_password: Joi.string().min(6).max(64).required(),
  confirm_password: Joi.string().min(6).max(64).required(),
})
  .custom((value, helpers) => {
    if (value.new_password !== value.confirm_password) {
      return helpers.error("any.custom", {
        message: "confirm_password must match new_password",
      });
    }

    return value;
  })
  .messages({
    "any.custom": "{{#message}}",
  });

const confirmPasswordChangeSchema = Joi.object({
  current_password: Joi.string().min(6).max(64).required(),
  new_password: Joi.string().min(6).max(64).required(),
  confirm_password: Joi.string().min(6).max(64).required(),
  code: Joi.string()
    .trim()
    .length(6)
    .pattern(/^\d{6}$/)
    .required(),
})
  .custom((value, helpers) => {
    if (value.new_password !== value.confirm_password) {
      return helpers.error("any.custom", {
        message: "confirm_password must match new_password",
      });
    }

    return value;
  })
  .messages({
    "any.custom": "{{#message}}",
  });

const updateProfileSchema = Joi.object({
  full_name: Joi.string().trim().min(2).max(100),
  username: Joi.string()
    .trim()
    .min(3)
    .max(64)
    .pattern(/^[a-zA-Z0-9_]+$/),
  email: Joi.string().trim().email(),
  current_password: Joi.string().min(6).max(64),
  new_password: Joi.string().min(6).max(64),
  telegram_enabled: Joi.boolean(),
  telegram_chat_id: Joi.alternatives().try(
    Joi.string()
      .trim()
      .pattern(/^-?\d+$/)
      .max(20),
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
  verifyLoginCodeSchema,
  verifyRegisterCodeSchema,
  requestPasswordChangeCodeSchema,
  confirmPasswordChangeSchema,
  updateProfileSchema,
};
