const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const { sequelize } = require("../models");
const { runMigrations } = require("../migrations");

async function seedDatabase() {
  try {
    console.log("Starting DB bootstrap...");

    await sequelize.authenticate();
    console.log("Database connection OK");

    await sequelize.sync();
    console.log("Models synced");

    await runMigrations(sequelize);
    console.log("DB bootstrap completed");
  } catch (error) {
    console.error("DB bootstrap failed:", error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close().catch(() => {});
  }
}

seedDatabase();
