const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");

const dotenv = require("dotenv");
dotenv.config({ path: path.resolve(__dirname, ".env") });

const { sequelize } = require("./models");
const { runMigrations } = require("./migrations");
const authRoutes = require("./routes/auth.routes");
const accountRoutes = require("./routes/accounts.routes");
const transactionRoutes = require("./routes/transactions.routes");
const categoriesRoutes = require("./routes/categories.routes");
const goalsRoutes = require("./routes/goals.routes");
const recurringRoutes = require("./routes/recurring.routes");
const statisticsRoutes = require("./routes/statistics.routes");
const currenciesRoutes = require("./routes/currencies.routes");
const adminRoutes = require("./routes/admin.routes");
const {
  dispatchTelegramForAllUsers,
} = require("./services/telegramNotifications.service");
const {
  startTelegramConnectPolling,
} = require("./services/telegramConnect.service");
const {
  startExchangeRatesScheduler,
} = require("./services/exchangeRates.service");

const PORT = process.env.PORT;
const app = express();

app.use(helmet());

const allowedOrigins = new Set(["https://flow.corex.az"]);

const isLocalOrigin = (origin = "") => {
  return (
    /^http:\/\/localhost:\d+$/.test(origin) ||
    /^http:\/\/127\.0\.0\.1:\d+$/.test(origin)
  );
};

const corsOptions = {
  origin(origin, callback) {
    // Allow server-to-server calls and tools that don't send an Origin header.
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.has(origin) || isLocalOrigin(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));
app.use(express.json());

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, message: "Too many requests, please try again later" },
});

app.use(globalLimiter);

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/categories", categoriesRoutes);
app.use("/api/goals", goalsRoutes);
app.use("/api/recurring", recurringRoutes);
app.use("/api/stats", statisticsRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api", currenciesRoutes);

app.get("/", (req, res) => {
  res.status(200).json({
    ok: true,
    message: "server is working",
  });
});

let isTelegramDispatchRunning = false;

const runTelegramDispatchJob = async () => {
  if (isTelegramDispatchRunning) {
    return;
  }

  try {
    isTelegramDispatchRunning = true;
    const result = await dispatchTelegramForAllUsers();
    if (result.totalSent > 0) {
      console.log(
        `✓ Telegram notifications sent: ${result.totalSent} (users: ${result.userCount})`,
      );
    }
  } catch (error) {
    console.error("Telegram dispatch job failed:", error.message);
  } finally {
    isTelegramDispatchRunning = false;
  }
};

const startServer = async () => {
  try {
    console.log("🚀 Starting FinanceX server...");

    await sequelize.authenticate();
    console.log("✓ Database connected");

    await sequelize.sync();
    console.log("✓ Models synced");

    await runMigrations(sequelize);

    await startExchangeRatesScheduler();

    startTelegramConnectPolling();

    // Telegram delivery runs independently from notification fetch endpoint.
    await runTelegramDispatchJob();
    setInterval(runTelegramDispatchJob, 60 * 1000);

    app.listen(PORT, () => {
      console.log(`\n✓ Server is running on http://localhost:${PORT}\n`);
    });
  } catch (error) {
    console.error("\n❌ Server startup error:", error.message);
    process.exit(1);
  }
};

startServer();
