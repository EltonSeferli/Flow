const validationMiddleware = (schema, source = "body") => {
  return (req, res, next) => {
    if (!schema || typeof schema.validate !== "function") {
      return res.status(500).json({
        ok: false,
        message: "Validation schema is not configured correctly",
      });
    }

    const payload = req[source] || {};
    const { error, value } = schema.validate(payload, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        ok: false,
        message: "Validation failed",
        errors: error.details.map((detail) => detail.message),
      });
    }

    req[source] = value;
    return next();
  };
};

module.exports = validationMiddleware;
