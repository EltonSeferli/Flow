const express = require("express");
const cors = require("cors");

const dotenv = require("dotenv");
dotenv.config();

const { sequelize } = require("./models");
const authRoutes = require("./routes/auth.routes");
const accountRoutes = require("./routes/accounts.routes");
const transactionRoutes = require("./routes/transactions.routes");
const recurringRoutes = require("./routes/recurring.routes");
const statisticsRoutes = require("./routes/statistics.routes");

const PORT = process.env.PORT;
const app = express();
const corsOptions = {
  origin: true, // Allow all origins in development
  credentials: true,
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/recurring", recurringRoutes);
app.use("/api/stats", statisticsRoutes);

app.get("/", (req, res) => {
  res.status(200).json({
    ok: true,
    message: "server is working",
  });
});

const startServer = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync();

    app.listen(PORT, () => {
      console.log(`server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup error:", error.message);
    process.exit(1);
  }
};

startServer();
