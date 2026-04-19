const { DataTypes } = require("sequelize");
const sequelize = require("../config/db_connection");

const ExchangeRate = sequelize.define(
  "ExchangeRate",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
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
  },
  {
    tableName: "exchange_rates",
    indexes: [
      {
        unique: true,
        fields: ["base_currency", "target_currency"],
        name: "uq_exchange_rates_base_target",
      },
      {
        fields: ["is_popular"],
        name: "idx_exchange_rates_popular",
      },
    ],
  },
);

module.exports = ExchangeRate;
