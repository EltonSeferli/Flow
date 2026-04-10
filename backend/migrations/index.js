const { DataTypes } = require("sequelize");

/**
 * Migration system for database schema updates
 * Migrations run once per startup and are tracked
 */

const migrations = [
  {
    id: "001_add_accounts_deleted_column",
    description: "Add soft delete column to accounts table",
    async up(queryInterface) {
      const table = await queryInterface.describeTable("accounts");
      if (!table.deleted) {
        await queryInterface.addColumn("accounts", "deleted", {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false,
        });
        console.log("✓ Migration 001: Added 'deleted' column to accounts");
      }
    },
  },

  {
    id: "002_add_category_system_columns",
    description: "Add is_system and user_id columns to categories",
    async up(queryInterface) {
      const table = await queryInterface.describeTable("categories");

      if (!table.is_system) {
        await queryInterface.addColumn("categories", "is_system", {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false,
        });
        console.log("✓ Migration 002a: Added 'is_system' column to categories");
      }

      if (!table.user_id) {
        await queryInterface.addColumn("categories", "user_id", {
          type: DataTypes.INTEGER.UNSIGNED,
          allowNull: true,
        });
        console.log("✓ Migration 002b: Added 'user_id' column to categories");
      }
    },
  },

  {
    id: "003_seed_standard_categories",
    description: "Seed standard categories for all users",
    async up(queryInterface, sequelize) {
      const { Category } = require("../models");

      const standardCategories = [
        // INCOME categories
        { name: "Salary", type: "INCOME", is_system: true },
        { name: "Freelance", type: "INCOME", is_system: true },
        { name: "Investment Returns", type: "INCOME", is_system: true },
        { name: "Bonus", type: "INCOME", is_system: true },
        { name: "Gift", type: "INCOME", is_system: true },
        { name: "Other Income", type: "INCOME", is_system: true },
        // EXPENSE categories
        { name: "Food & Dining", type: "EXPENSE", is_system: true },
        { name: "Transportation", type: "EXPENSE", is_system: true },
        { name: "Utilities", type: "EXPENSE", is_system: true },
        { name: "Entertainment", type: "EXPENSE", is_system: true },
        { name: "Shopping", type: "EXPENSE", is_system: true },
        { name: "Healthcare", type: "EXPENSE", is_system: true },
        { name: "Education", type: "EXPENSE", is_system: true },
        { name: "Travel", type: "EXPENSE", is_system: true },
        { name: "Other Expense", type: "EXPENSE", is_system: true },
      ];

      let createdCount = 0;
      for (const category of standardCategories) {
        const [, created] = await Category.findOrCreate({
          where: { name: category.name, type: category.type },
          defaults: category,
        });
        if (created) {
          createdCount++;
        }
      }

      if (createdCount > 0) {
        console.log(
          `✓ Migration 003: Seeded ${createdCount} standard categories`,
        );
      }
    },
  },

  {
    id: "004_add_recurring_frequency_column",
    description: "Add frequency column to recurring_payments",
    async up(queryInterface) {
      const table = await queryInterface.describeTable("recurring_payments");

      if (!table.frequency) {
        await queryInterface.addColumn("recurring_payments", "frequency", {
          type: DataTypes.ENUM("MONTHLY", "ONE_TIME"),
          allowNull: false,
          defaultValue: "MONTHLY",
        });
        console.log(
          "✓ Migration 004: Added 'frequency' column to recurring_payments",
        );
      }
    },
  },
];

/**
 * Run all pending migrations
 * @param {Object} sequelize - Sequelize instance
 * @returns {Promise<void>}
 */
async function runMigrations(sequelize) {
  try {
    console.log("\n🔧 Running database migrations...");

    for (const migration of migrations) {
      try {
        await migration.up(sequelize.getQueryInterface(), sequelize);
      } catch (error) {
        console.error(`✗ Migration ${migration.id} failed:`, error.message);
        throw error;
      }
    }

    console.log("✓ All migrations completed successfully\n");
  } catch (error) {
    console.error("❌ Migration process failed:", error.message);
    throw error;
  }
}

module.exports = {
  migrations,
  runMigrations,
};
