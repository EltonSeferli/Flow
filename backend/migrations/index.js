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
        { name: "Goal", type: "EXPENSE", is_system: true },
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

  {
    id: "005_add_transaction_goal_column",
    description: "Add goal_id column to transactions",
    async up(queryInterface) {
      const table = await queryInterface.describeTable("transactions");

      if (!table.goal_id) {
        await queryInterface.addColumn("transactions", "goal_id", {
          type: DataTypes.UUID,
          allowNull: true,
        });
        console.log("✓ Migration 005: Added 'goal_id' column to transactions");
      }
    },
  },

  {
    id: "006_add_recurring_goal_column",
    description: "Add goal_id column to recurring_payments",
    async up(queryInterface) {
      const table = await queryInterface.describeTable("recurring_payments");

      if (!table.goal_id) {
        await queryInterface.addColumn("recurring_payments", "goal_id", {
          type: DataTypes.UUID,
          allowNull: true,
        });
        console.log(
          "✓ Migration 006: Added 'goal_id' column to recurring_payments",
        );
      }
    },
  },

  {
    id: "007_create_monthly_financial_summaries_table",
    description:
      "Create monthly_financial_summaries table for per-user monthly totals",
    async up(queryInterface) {
      const allTables = await queryInterface.showAllTables();
      const normalizedTableNames = (allTables || []).map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (item && typeof item.tableName === "string") {
          return item.tableName;
        }

        return "";
      });

      if (!normalizedTableNames.includes("monthly_financial_summaries")) {
        await queryInterface.createTable("monthly_financial_summaries", {
          id: {
            type: DataTypes.INTEGER.UNSIGNED,
            autoIncrement: true,
            primaryKey: true,
            allowNull: false,
          },
          user_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
          },
          month_year: {
            type: DataTypes.STRING(7),
            allowNull: false,
          },
          total_income: {
            type: DataTypes.DECIMAL(18, 2),
            allowNull: false,
            defaultValue: 0,
          },
          total_expense: {
            type: DataTypes.DECIMAL(18, 2),
            allowNull: false,
            defaultValue: 0,
          },
          net_savings: {
            type: DataTypes.DECIMAL(18, 2),
            allowNull: false,
            defaultValue: 0,
          },
          createdAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
          },
          updatedAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
          },
        });

        await queryInterface.addIndex(
          "monthly_financial_summaries",
          ["user_id", "month_year"],
          {
            unique: true,
            name: "uq_monthly_financial_summaries_user_month",
          },
        );

        console.log(
          "✓ Migration 007: Created 'monthly_financial_summaries' table",
        );
      }
    },
  },

  {
    id: "008_create_notifications_table",
    description: "Create notifications table for persistent user alerts",
    async up(queryInterface) {
      const allTables = await queryInterface.showAllTables();
      const normalizedTableNames = (allTables || []).map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (item && typeof item.tableName === "string") {
          return item.tableName;
        }

        return "";
      });

      if (!normalizedTableNames.includes("notifications")) {
        await queryInterface.createTable("notifications", {
          id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
            allowNull: false,
          },
          user_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
          },
          notification_key: {
            type: DataTypes.STRING(191),
            allowNull: false,
          },
          type: {
            type: DataTypes.STRING(64),
            allowNull: false,
          },
          title: {
            type: DataTypes.STRING(191),
            allowNull: false,
          },
          message: {
            type: DataTypes.TEXT,
            allowNull: false,
          },
          severity: {
            type: DataTypes.STRING(32),
            allowNull: false,
            defaultValue: "INFO",
          },
          is_read: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
          },
          read_at: {
            type: DataTypes.DATE,
            allowNull: true,
          },
          email_sent_at: {
            type: DataTypes.DATE,
            allowNull: true,
          },
          telegram_sent_at: {
            type: DataTypes.DATE,
            allowNull: true,
          },
          metadata: {
            type: DataTypes.JSON,
            allowNull: true,
          },
          createdAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
          },
          updatedAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
          },
        });

        await queryInterface.addIndex(
          "notifications",
          ["user_id", "notification_key"],
          {
            unique: true,
            name: "uq_notifications_user_key",
          },
        );

        await queryInterface.addIndex("notifications", ["user_id", "is_read"], {
          name: "idx_notifications_user_read",
        });

        console.log("✓ Migration 008: Created 'notifications' table");
      }
    },
  },

  {
    id: "009_add_notification_delivery_columns",
    description: "Add delivery tracking columns to notifications if missing",
    async up(queryInterface) {
      const allTables = await queryInterface.showAllTables();
      const normalizedTableNames = (allTables || []).map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (item && typeof item.tableName === "string") {
          return item.tableName;
        }

        return "";
      });

      if (!normalizedTableNames.includes("notifications")) {
        return;
      }

      const table = await queryInterface.describeTable("notifications");

      if (!table.email_sent_at) {
        await queryInterface.addColumn("notifications", "email_sent_at", {
          type: DataTypes.DATE,
          allowNull: true,
        });
        console.log("✓ Migration 009a: Added 'email_sent_at' to notifications");
      }

      if (!table.telegram_sent_at) {
        await queryInterface.addColumn("notifications", "telegram_sent_at", {
          type: DataTypes.DATE,
          allowNull: true,
        });
        console.log(
          "✓ Migration 009b: Added 'telegram_sent_at' to notifications",
        );
      }
    },
  },
  {
    id: "010_add_user_telegram_configuration",
    description: "Add telegram settings columns to users table",
    async up(queryInterface) {
      const allTables = await queryInterface.showAllTables();
      const normalizedTableNames = (allTables || []).map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (item && typeof item.tableName === "string") {
          return item.tableName;
        }

        return "";
      });

      if (!normalizedTableNames.includes("users")) {
        return;
      }

      const table = await queryInterface.describeTable("users");

      if (!table.telegram_chat_id) {
        await queryInterface.addColumn("users", "telegram_chat_id", {
          type: DataTypes.STRING(64),
          allowNull: true,
        });
        console.log("✓ Migration 010a: Added 'telegram_chat_id' to users");
      }

      if (!table.telegram_enabled) {
        await queryInterface.addColumn("users", "telegram_enabled", {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false,
        });
        console.log("✓ Migration 010b: Added 'telegram_enabled' to users");
      }
    },
  },
  {
    id: "011_add_user_telegram_connect_columns",
    description: "Add persistent telegram connect code columns to users",
    async up(queryInterface) {
      const allTables = await queryInterface.showAllTables();
      const normalizedTableNames = (allTables || []).map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (item && typeof item.tableName === "string") {
          return item.tableName;
        }

        return "";
      });

      if (!normalizedTableNames.includes("users")) {
        return;
      }

      const table = await queryInterface.describeTable("users");

      if (!table.telegram_connect_code) {
        await queryInterface.addColumn("users", "telegram_connect_code", {
          type: DataTypes.STRING(64),
          allowNull: true,
        });
        console.log("✓ Migration 011a: Added 'telegram_connect_code' to users");
      }

      if (!table.telegram_connect_expires_at) {
        await queryInterface.addColumn("users", "telegram_connect_expires_at", {
          type: DataTypes.DATE,
          allowNull: true,
        });
        console.log(
          "✓ Migration 011b: Added 'telegram_connect_expires_at' to users",
        );
      }
    },
  },
  {
    id: "012_add_user_ownership_columns",
    description:
      "Add user_id to accounts, recurring_payments and transactions; backfill where possible",
    async up(queryInterface, sequelize) {
      const allTables = await queryInterface.showAllTables();
      const normalizedTableNames = (allTables || []).map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (item && typeof item.tableName === "string") {
          return item.tableName;
        }

        return "";
      });

      if (normalizedTableNames.includes("accounts")) {
        const accountTable = await queryInterface.describeTable("accounts");

        if (!accountTable.user_id) {
          await queryInterface.addColumn("accounts", "user_id", {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: true,
          });
          console.log("✓ Migration 012a: Added 'user_id' to accounts");
        }
      }

      if (normalizedTableNames.includes("recurring_payments")) {
        const recurringTable =
          await queryInterface.describeTable("recurring_payments");

        if (!recurringTable.user_id) {
          await queryInterface.addColumn("recurring_payments", "user_id", {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: true,
          });
          console.log(
            "✓ Migration 012b: Added 'user_id' to recurring_payments",
          );
        }
      }

      if (normalizedTableNames.includes("transactions")) {
        const transactionTable =
          await queryInterface.describeTable("transactions");

        if (!transactionTable.user_id) {
          await queryInterface.addColumn("transactions", "user_id", {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: true,
          });
          console.log("✓ Migration 012c: Added 'user_id' to transactions");
        }
      }

      // Backfill ownership where account links make it deterministic.
      try {
        await sequelize.query(`
          UPDATE recurring_payments rp
          JOIN accounts a ON a.id = rp.account_id
          SET rp.user_id = a.user_id
          WHERE rp.user_id IS NULL AND a.user_id IS NOT NULL
        `);

        await sequelize.query(`
          UPDATE transactions t
          LEFT JOIN accounts af ON af.id = t.from_account_id
          LEFT JOIN accounts at ON at.id = t.to_account_id
          SET t.user_id = COALESCE(af.user_id, at.user_id)
          WHERE t.user_id IS NULL AND COALESCE(af.user_id, at.user_id) IS NOT NULL
        `);

        const [userRows] = await sequelize.query(
          "SELECT id FROM users ORDER BY id ASC LIMIT 2",
        );

        if (Array.isArray(userRows) && userRows.length === 1) {
          const onlyUserId = Number(userRows[0].id);
          if (Number.isInteger(onlyUserId) && onlyUserId > 0) {
            await sequelize.query(
              `UPDATE accounts SET user_id = :userId WHERE user_id IS NULL`,
              {
                replacements: { userId: onlyUserId },
              },
            );

            await sequelize.query(
              `UPDATE recurring_payments SET user_id = :userId WHERE user_id IS NULL`,
              {
                replacements: { userId: onlyUserId },
              },
            );

            await sequelize.query(
              `UPDATE transactions SET user_id = :userId WHERE user_id IS NULL`,
              {
                replacements: { userId: onlyUserId },
              },
            );
          }
        }

        console.log(
          "✓ Migration 012d: Backfilled user ownership where possible",
        );
      } catch (error) {
        console.warn("⚠ Migration 012 backfill warning:", error.message);
      }
    },
  },
  {
    id: "013_add_user_login_verification_columns",
    description: "Add login code hash and expiry columns to users",
    async up(queryInterface) {
      const allTables = await queryInterface.showAllTables();
      const normalizedTableNames = (allTables || []).map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (item && typeof item.tableName === "string") {
          return item.tableName;
        }

        return "";
      });

      if (!normalizedTableNames.includes("users")) {
        return;
      }

      const table = await queryInterface.describeTable("users");

      if (!table.login_code_hash) {
        await queryInterface.addColumn("users", "login_code_hash", {
          type: DataTypes.STRING(255),
          allowNull: true,
        });
        console.log("✓ Migration 013a: Added 'login_code_hash' to users");
      }

      if (!table.login_code_expires_at) {
        await queryInterface.addColumn("users", "login_code_expires_at", {
          type: DataTypes.DATE,
          allowNull: true,
        });
        console.log("✓ Migration 013b: Added 'login_code_expires_at' to users");
      }
    },
  },
  {
    id: "014_add_user_password_change_verification_columns",
    description: "Add password change code hash and expiry columns to users",
    async up(queryInterface) {
      const allTables = await queryInterface.showAllTables();
      const normalizedTableNames = (allTables || []).map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (item && typeof item.tableName === "string") {
          return item.tableName;
        }

        return "";
      });

      if (!normalizedTableNames.includes("users")) {
        return;
      }

      const table = await queryInterface.describeTable("users");

      if (!table.password_change_code_hash) {
        await queryInterface.addColumn("users", "password_change_code_hash", {
          type: DataTypes.STRING(255),
          allowNull: true,
        });
        console.log(
          "✓ Migration 014a: Added 'password_change_code_hash' to users",
        );
      }

      if (!table.password_change_code_expires_at) {
        await queryInterface.addColumn(
          "users",
          "password_change_code_expires_at",
          {
            type: DataTypes.DATE,
            allowNull: true,
          },
        );
        console.log(
          "✓ Migration 014b: Added 'password_change_code_expires_at' to users",
        );
      }
    },
  },
  {
    id: "015_add_user_register_verification_columns",
    description: "Add registration verification columns to users",
    async up(queryInterface) {
      const allTables = await queryInterface.showAllTables();
      const normalizedTableNames = (allTables || []).map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (item && typeof item.tableName === "string") {
          return item.tableName;
        }

        return "";
      });

      if (!normalizedTableNames.includes("users")) {
        return;
      }

      const table = await queryInterface.describeTable("users");

      if (!table.register_code_hash) {
        await queryInterface.addColumn("users", "register_code_hash", {
          type: DataTypes.STRING(255),
          allowNull: true,
        });
        console.log("✓ Migration 015a: Added 'register_code_hash' to users");
      }

      if (!table.register_code_expires_at) {
        await queryInterface.addColumn("users", "register_code_expires_at", {
          type: DataTypes.DATE,
          allowNull: true,
        });
        console.log(
          "✓ Migration 015b: Added 'register_code_expires_at' to users",
        );
      }

      if (!table.is_email_verified) {
        await queryInterface.addColumn("users", "is_email_verified", {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: true,
        });
        console.log("✓ Migration 015c: Added 'is_email_verified' to users");
      }
    },
  },
  {
    id: "016_create_exchange_rates_table",
    description:
      "Create exchange_rates table and ensure columns for rate sync metadata",
    async up(queryInterface) {
      const allTables = await queryInterface.showAllTables();
      const normalizedTableNames = (allTables || []).map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (item && typeof item.tableName === "string") {
          return item.tableName;
        }

        return "";
      });

      if (!normalizedTableNames.includes("exchange_rates")) {
        await queryInterface.createTable("exchange_rates", {
          id: {
            type: DataTypes.INTEGER.UNSIGNED,
            autoIncrement: true,
            primaryKey: true,
            allowNull: false,
          },
          base_currency: {
            type: DataTypes.STRING(3),
            allowNull: false,
          },
          target_currency: {
            type: DataTypes.STRING(3),
            allowNull: false,
          },
          rate: {
            type: DataTypes.DECIMAL(18, 6),
            allowNull: false,
          },
          time_last_update_unix: {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: true,
          },
          time_last_update_utc: {
            type: DataTypes.STRING(64),
            allowNull: true,
          },
          is_popular: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
          },
          created_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
          },
          updated_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
          },
        });

        console.log("✓ Migration 016a: Created 'exchange_rates' table");
      }

      const table = await queryInterface.describeTable("exchange_rates");

      if (!table.base_currency) {
        await queryInterface.addColumn("exchange_rates", "base_currency", {
          type: DataTypes.STRING(3),
          allowNull: false,
          defaultValue: "USD",
        });
      }

      if (!table.target_currency) {
        await queryInterface.addColumn("exchange_rates", "target_currency", {
          type: DataTypes.STRING(3),
          allowNull: false,
          defaultValue: "USD",
        });
      }

      if (!table.rate) {
        await queryInterface.addColumn("exchange_rates", "rate", {
          type: DataTypes.DECIMAL(18, 6),
          allowNull: false,
          defaultValue: 1,
        });
      }

      if (!table.time_last_update_unix) {
        await queryInterface.addColumn(
          "exchange_rates",
          "time_last_update_unix",
          {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: true,
          },
        );
      }

      if (!table.time_last_update_utc) {
        await queryInterface.addColumn(
          "exchange_rates",
          "time_last_update_utc",
          {
            type: DataTypes.STRING(64),
            allowNull: true,
          },
        );
      }

      if (!table.is_popular) {
        await queryInterface.addColumn("exchange_rates", "is_popular", {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false,
        });
      }

      const indexes = await queryInterface.showIndex("exchange_rates");
      const indexNames = new Set((indexes || []).map((index) => index.name));

      if (!indexNames.has("uq_exchange_rates_base_target")) {
        await queryInterface.addIndex(
          "exchange_rates",
          ["base_currency", "target_currency"],
          {
            unique: true,
            name: "uq_exchange_rates_base_target",
          },
        );
      }

      if (!indexNames.has("idx_exchange_rates_popular")) {
        await queryInterface.addIndex("exchange_rates", ["is_popular"], {
          name: "idx_exchange_rates_popular",
        });
      }

      console.log(
        "✓ Migration 016b: Ensured exchange_rates columns and indexes",
      );
    },
  },
  {
    id: "017_seed_admin_user",
    description: "Create default admin user if it does not exist",
    async up(queryInterface, sequelize) {
      const bcrypt = require("bcrypt");
      const { Op } = require("sequelize");
      const { User } = require("../models");

      const legacyAdminEmail = "admin@financex.local";
      const previousAdminEmail = "admin@financex.com";
      const adminEmail = "khayal.corex@gmail.com";
      const defaultPassword = "Admin@123456";

      try {
        const existingAdmin = await User.findOne({
          where: {
            email: {
              [Op.in]: [adminEmail, previousAdminEmail, legacyAdminEmail],
            },
          },
        });

        if (existingAdmin) {
          if (existingAdmin.email !== adminEmail) {
            existingAdmin.email = adminEmail;
            existingAdmin.role = "ADMIN";
            existingAdmin.is_email_verified = true;
            await existingAdmin.save();

            console.log(
              "✓ Migration 017: Updated legacy admin email to khayal.corex@gmail.com",
            );
          } else {
            console.log(
              "✓ Migration 017: Admin user already exists, skipping creation",
            );
          }

          return;
        }

        const hashedPassword = await bcrypt.hash(defaultPassword, 10);

        await User.create({
          full_name: "Administrator",
          email: adminEmail,
          password: hashedPassword,
          role: "ADMIN",
          is_email_verified: true,
          telegram_enabled: false,
        });

        console.log(
          `✓ Migration 017: Created admin user (email: ${adminEmail})`,
        );
      } catch (error) {
        console.warn("⚠ Migration 017 warning:", error.message);
      }
    },
  },
  {
    id: "018_add_otp_attempt_counters",
    description: "Add OTP attempt counter columns to users table",
    async up(queryInterface) {
      const allTables = await queryInterface.showAllTables();
      const normalizedTableNames = (allTables || []).map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item.tableName === "string") return item.tableName;
        return "";
      });

      if (!normalizedTableNames.includes("users")) {
        return;
      }

      const table = await queryInterface.describeTable("users");

      if (!table.login_code_attempts) {
        await queryInterface.addColumn("users", "login_code_attempts", {
          type: DataTypes.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 0,
        });
        console.log("✓ Migration 018a: Added 'login_code_attempts' to users");
      }

      if (!table.register_code_attempts) {
        await queryInterface.addColumn("users", "register_code_attempts", {
          type: DataTypes.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 0,
        });
        console.log(
          "✓ Migration 018b: Added 'register_code_attempts' to users",
        );
      }
    },
  },
  {
    id: "020_add_username_to_users",
    description: "Add username column to users table",
    async up(queryInterface) {
      const allTables = await queryInterface.showAllTables();
      const normalizedTableNames = (allTables || []).map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item.tableName === "string") return item.tableName;
        return "";
      });

      if (!normalizedTableNames.includes("users")) {
        return;
      }

      const table = await queryInterface.describeTable("users");

      if (!table.username) {
        await queryInterface.addColumn("users", "username", {
          type: DataTypes.STRING(64),
          allowNull: true,
          unique: true,
        });
        console.log("✓ Migration 020: Added 'username' column to users");
      }
    },
  },
  {
    id: "019_create_admin_system_logs_table",
    description: "Create admin_system_logs table for admin activity history",
    async up(queryInterface) {
      const allTables = await queryInterface.showAllTables();
      const normalizedTableNames = (allTables || []).map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item.tableName === "string") return item.tableName;
        return "";
      });

      if (normalizedTableNames.includes("admin_system_logs")) {
        return;
      }

      await queryInterface.createTable("admin_system_logs", {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
          allowNull: false,
        },
        actor_user_id: {
          type: DataTypes.INTEGER.UNSIGNED,
          allowNull: true,
        },
        level: {
          type: DataTypes.ENUM("INFO", "WARNING", "ERROR"),
          allowNull: false,
          defaultValue: "INFO",
        },
        action: {
          type: DataTypes.STRING(120),
          allowNull: false,
        },
        message: {
          type: DataTypes.STRING(255),
          allowNull: false,
        },
        details: {
          type: DataTypes.JSON,
          allowNull: true,
        },
        request_ip: {
          type: DataTypes.STRING(64),
          allowNull: true,
        },
        user_agent: {
          type: DataTypes.STRING(512),
          allowNull: true,
        },
        created_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        updated_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
      });

      await queryInterface.addIndex("admin_system_logs", ["created_at"], {
        name: "idx_admin_system_logs_created_at",
      });

      await queryInterface.addIndex("admin_system_logs", ["level"], {
        name: "idx_admin_system_logs_level",
      });

      await queryInterface.addIndex("admin_system_logs", ["action"], {
        name: "idx_admin_system_logs_action",
      });

      console.log("✓ Migration 019: Created 'admin_system_logs' table");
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
