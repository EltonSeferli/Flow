const sequelize = require("../config/db_connection");

const Account = require("./account.model");
const Category = require("./category.model");
const Transaction = require("./transaction.model");
const RecurringPayment = require("./recurringPayment.model");
const User = require("./user.model");

// User to Category relationship
User.hasMany(Category, {
  foreignKey: "user_id",
  as: "customCategories",
});
Category.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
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
  Transaction,
  RecurringPayment,
};
