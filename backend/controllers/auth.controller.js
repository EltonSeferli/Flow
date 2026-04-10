const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { User } = require("../models");

const getJwtConfig = () => {
  const secret = process.env.JWT_SECRET || process.env.JWT_SECURITY;
  const expiresIn =
    process.env.JWT_EXPIRES_IN || process.env.JWT_EXPIRE || "7d";

  if (!secret) {
    throw new Error(
      "Server auth config is missing. Set JWT_SECRET in backend .env and restart server.",
    );
  }

  return { secret, expiresIn };
};

const buildAuthResponse = (user) => {
  const { secret, expiresIn } = getJwtConfig();

  const payload = {
    id: user.id,
    email: user.email,
    role: user.role,
  };

  const token = jwt.sign(payload, secret, { expiresIn });

  return {
    token,
    user: {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
    },
  };
};

const register = async (req, res) => {
  try {
    const { full_name, email, password } = req.body;

    const existingUser = await User.findOne({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      return res.status(409).json({
        ok: false,
        message: "User with this email already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      full_name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: "USER",
    });

    const auth = buildAuthResponse(user);

    return res.status(201).json({
      ok: true,
      message: "User registered successfully",
      data: auth,
    });
  } catch (error) {
    const status = error.message.includes("Server auth config is missing")
      ? 500
      : 400;

    return res.status(status).json({
      ok: false,
      message: error.message,
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      return res.status(401).json({
        ok: false,
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        ok: false,
        message: "Invalid email or password",
      });
    }

    const auth = buildAuthResponse(user);

    return res.status(200).json({
      ok: true,
      message: "Login successful",
      data: auth,
    });
  } catch (error) {
    const status = error.message.includes("Server auth config is missing")
      ? 500
      : 400;

    return res.status(status).json({
      ok: false,
      message: error.message,
    });
  }
};

module.exports = {
  register,
  login,
};
