const { DataTypes } = require("sequelize");
const sequelize = require("../config/db_connection");

const MonthlyFinancialSummary = sequelize.define(
  "MonthlyFinancialSummary",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    month_year: {
      type: DataTypes.STRING(7),
      allowNull: false,
      validate: {
        is: /^\d{4}-\d{2}$/,
      },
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
  },
  {
    tableName: "monthly_financial_summaries",
    indexes: [
      {
        unique: true,
        fields: ["user_id", "month_year"],
        name: "uq_monthly_financial_summaries_user_month",
      },
    ],
  },
);

module.exports = MonthlyFinancialSummary;
