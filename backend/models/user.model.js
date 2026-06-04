const { DataTypes } = require("sequelize");
const sequelize = require("../config/db_connection");

const User = sequelize.define(
  "User",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    full_name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },
    username: {
      type: DataTypes.STRING(64),
      allowNull: true,
      unique: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM("USER", "ADMIN"),
      allowNull: false,
      defaultValue: "USER",
    },
    telegram_chat_id: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    telegram_enabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    telegram_connect_code: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    telegram_connect_expires_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    login_code_hash: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    login_code_expires_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    login_code_attempts: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    password_change_code_hash: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    password_change_code_expires_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    register_code_hash: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    register_code_expires_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    register_code_attempts: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    is_email_verified: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: "users",
  },
);

module.exports = User;
