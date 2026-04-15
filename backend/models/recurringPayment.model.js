const { DataTypes } = require("sequelize");
const sequelize = require("../config/db_connection");

const RecurringPayment = sequelize.define(
  "RecurringPayment",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },
    amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("PENDING", "COMPLETED", "CANCELLED"),
      allowNull: false,
      defaultValue: "PENDING",
    },
    frequency: {
      type: DataTypes.ENUM("MONTHLY", "ONE_TIME"),
      allowNull: false,
      defaultValue: "MONTHLY",
    },
    due_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    user_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    account_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    goal_id: {
      type: DataTypes.UUID,
      allowNull: true,
    },
  },
  {
    tableName: "recurring_payments",
  },
);

module.exports = RecurringPayment;
