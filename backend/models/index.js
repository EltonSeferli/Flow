const sequelize = require("../config/db_connection");

const Account = require("./account.model");
const Category = require("./category.model");
const Goal = require("./goal.model");
const MonthlyFinancialSummary = require("./monthlyFinancialSummary.model");
const Notification = require("./notification.model");
const AdminSystemLog = require("./adminSystemLog.model");
const Transaction = require("./transaction.model");
const RecurringPayment = require("./recurringPayment.model");
const User = require("./user.model");
const ExchangeRate = require("./exchangeRate.model");

// User to Category relationship
User.hasMany(Category, {
  foreignKey: "user_id",
  as: "customCategories",
});
Category.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
});

User.hasMany(Goal, {
  foreignKey: "user_id",
  as: "goals",
});
Goal.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
});

User.hasMany(MonthlyFinancialSummary, {
  foreignKey: "user_id",
  as: "monthlyFinancialSummaries",
});
MonthlyFinancialSummary.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
});

User.hasMany(Notification, {
  foreignKey: "user_id",
  as: "notifications",
});
Notification.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
});

User.hasMany(AdminSystemLog, {
  foreignKey: "actor_user_id",
  as: "adminLogs",
});
AdminSystemLog.belongsTo(User, {
  foreignKey: "actor_user_id",
  as: "actor",
});

User.hasMany(Account, {
  foreignKey: "user_id",
  as: "accounts",
});
Account.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
});

User.hasMany(Transaction, {
  foreignKey: "user_id",
  as: "transactions",
});
Transaction.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
});

User.hasMany(RecurringPayment, {
  foreignKey: "user_id",
  as: "recurringPayments",
});
RecurringPayment.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
});

Goal.hasMany(Transaction, {
  foreignKey: "goal_id",
  as: "transactions",
});
Transaction.belongsTo(Goal, {
  foreignKey: "goal_id",
  as: "goal",
});

Goal.hasMany(RecurringPayment, {
  foreignKey: "goal_id",
  as: "recurringPayments",
});
RecurringPayment.belongsTo(Goal, {
  foreignKey: "goal_id",
  as: "goal",
});

Category.hasMany(Transaction, {
  foreignKey: "category_id",
  as: "transactions",
});
Transaction.belongsTo(Category, {
  foreignKey: "category_id",
  as: "category",
});

Account.hasMany(Transaction, {
  foreignKey: "from_account_id",
  as: "outgoingTransactions",
});
Transaction.belongsTo(Account, {
  foreignKey: "from_account_id",
  as: "fromAccount",
});

Account.hasMany(Transaction, {
  foreignKey: "to_account_id",
  as: "incomingTransactions",
});
Transaction.belongsTo(Account, {
  foreignKey: "to_account_id",
  as: "toAccount",
});

Account.hasMany(RecurringPayment, {
  foreignKey: "account_id",
  as: "recurringPayments",
});
RecurringPayment.belongsTo(Account, {
  foreignKey: "account_id",
  as: "account",
});

module.exports = {
  sequelize,
  User,
  Account,
  Category,
  Goal,
  MonthlyFinancialSummary,
  Notification,
  AdminSystemLog,
  Transaction,
  RecurringPayment,
  ExchangeRate,
};
