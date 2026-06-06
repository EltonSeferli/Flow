"use strict";

const { sequelize } = require("./models");
const { runMigrations } = require("./migrations");

runMigrations(sequelize)
  .then(() => {
    sequelize.close();
    process.exit(0);
  })
  .catch((err) => {
    console.error("Migration failed:", err);
    sequelize.close();
    process.exit(1);
  });
