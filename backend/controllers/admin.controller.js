const {
  sequelize,
  User,
  Account,
  Transaction,
  Goal,
  RecurringPayment,
  Category,
  AdminSystemLog,
} = require("../models");
const { Op } = require("sequelize");
const bcrypt = require("bcrypt");
const { createTransactionEntry } = require("./transactions.controller");
const { sendTelegramMessage } = require("../utils/telegram");
const { createAuditLog: createAdminSystemLog } = require("../utils/auditLog");

const USERNAME_REGEX = /^[a-zA-Z0-9_]+$/;

const getNextMonthlyDueDate = (dateValue) => {
  const current = new Date(`${dateValue}T00:00:00.000Z`);
  const year = current.getUTCFullYear();
  const month = current.getUTCMonth();
  const day = current.getUTCDate();

  const nextMonthLastDay = new Date(Date.UTC(year, month + 2, 0)).getUTCDate();
  const safeDay = Math.min(day, nextMonthLastDay);
  const nextDueDate = new Date(Date.UTC(year, month + 1, safeDay));

  return nextDueDate.toISOString().slice(0, 10);
};

// Get all users with pagination and search
exports.getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = "", role } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = {};

    if (search) {
      whereClause = {
        [Op.or]: [
          { full_name: { [Op.like]: `%${search}%` } },
          { email: { [Op.like]: `%${search}%` } },
        ],
      };
    }

    if (role && (role === "USER" || role === "ADMIN")) {
      whereClause.role = role;
    }

    const { count, rows } = await User.findAndCountAll({
      where: whereClause,
      attributes: {
        exclude: ["password"],
      },
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [["created_at", "DESC"]],
    });

    res.status(200).json({
      ok: true,
      data: {
        users: rows,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

// Create new user (admin only)
exports.createUser = async (req, res) => {
  try {
    const { full_name, email, password, role = "USER" } = req.body;

    // Validation
    if (!full_name || !full_name.trim()) {
      return res.status(400).json({
        ok: false,
        message: "Full name is required",
      });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({
        ok: false,
        message: "Email is required",
      });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({
        ok: false,
        message: "Password must be at least 6 characters",
      });
    }

    if (!["USER", "ADMIN"].includes(role)) {
      return res.status(400).json({
        ok: false,
        message: "Invalid role selected",
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        ok: false,
        message: "Email already in use",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const newUser = await User.create({
      full_name: full_name.trim(),
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      role,
    });

    await createAdminSystemLog({
      req,
      action: "ADMIN_USER_CREATED",
      message: `Admin created user ${newUser.email}`,
      details: {
        user_id: newUser.id,
        email: newUser.email,
        role: newUser.role,
      },
    });

    // Return user without password
    const safeUser = await User.findByPk(newUser.id, {
      attributes: { exclude: ["password"] },
    });

    res.status(201).json({
      ok: true,
      message: "User created successfully",
      data: { user: safeUser },
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

// Get user details with all related data
exports.getUserDetails = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findByPk(userId, {
      attributes: {
        exclude: ["password"],
      },
      include: [
        {
          association: "accounts",
          attributes: ["id", "name", "type", "balance", "currency"],
        },
      ],
    });

    if (!user) {
      return res.status(404).json({
        ok: false,
        message: "User not found",
      });
    }

    const accounts = await Account.findAll({
      where: { user_id: userId },
      attributes: ["id", "name"],
    });

    const transactions = await Transaction.count({
      where: { user_id: userId },
    });

    const goals = await Goal.count({
      where: { user_id: userId },
    });

    res.status(200).json({
      ok: true,
      data: {
        user,
        stats: {
          accountsCount: accounts.length,
          transactionsCount: transactions,
          goalsCount: goals,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

// Update user role
exports.updateUserRole = async (req, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!["USER", "ADMIN"].includes(role)) {
      return res.status(400).json({
        ok: false,
        message: "Invalid role",
      });
    }

    if (userId == req.user.id) {
      return res.status(400).json({
        ok: false,
        message: "Cannot change your own role",
      });
    }

    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(404).json({
        ok: false,
        message: "User not found",
      });
    }

    await user.update({ role });

    await createAdminSystemLog({
      req,
      action: "ADMIN_USER_ROLE_UPDATED",
      message: `Admin updated user role for ${user.email}`,
      details: {
        user_id: user.id,
        email: user.email,
        role,
      },
    });

    res.status(200).json({
      ok: true,
      message: "User role updated successfully",
      data: { user: { id: user.id, email: user.email, role: user.role } },
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

// Delete user (soft delete concept - can be extended)
exports.deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;

    if (userId == req.user.id) {
      return res.status(400).json({
        ok: false,
        message: "Cannot delete your own account",
      });
    }

    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(404).json({
        ok: false,
        message: "User not found",
      });
    }

    // Delete user data
    await Account.destroy({ where: { user_id: userId } });
    await Transaction.destroy({ where: { user_id: userId } });
    await Goal.destroy({ where: { user_id: userId } });
    await user.destroy();

    await createAdminSystemLog({
      req,
      action: "ADMIN_USER_DELETED",
      message: `Admin deleted user ${user.email}`,
      details: {
        user_id: user.id,
        email: user.email,
      },
    });

    res.status(200).json({
      ok: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

// Update user details (admin)
exports.updateUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { full_name, username, email, password, role } = req.body;

    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(404).json({ ok: false, message: "User not found" });
    }

    const updates = {};

    if (full_name) updates.full_name = full_name;

    if (typeof username === "string") {
      const trimmedUsername = username.trim();

      if (trimmedUsername) {
        if (!USERNAME_REGEX.test(trimmedUsername)) {
          return res.status(400).json({
            ok: false,
            message:
              "Username may only contain letters, numbers, and underscores",
          });
        }

        if (trimmedUsername !== user.username) {
          const existingUser = await User.findOne({
            where: {
              username: trimmedUsername,
              id: { [Op.ne]: user.id },
            },
          });

          if (existingUser) {
            return res.status(409).json({
              ok: false,
              message: "Username already taken",
            });
          }
        }

        updates.username = trimmedUsername;
      }
    }

    if (email) updates.email = email;
    if (typeof role === "string") {
      if (!["USER", "ADMIN"].includes(role)) {
        return res.status(400).json({
          ok: false,
          message: "Invalid role selected",
        });
      }

      if (userId == req.user?.id && role !== user.role) {
        return res.status(400).json({
          ok: false,
          message: "Cannot change your own role",
        });
      }

      updates.role = role;
    }

    if (password) {
      const hashed = await bcrypt.hash(password, 10);
      updates.password = hashed;
    }

    await user.update(updates);

    await createAdminSystemLog({
      req,
      action: "ADMIN_USER_UPDATED",
      message: `Admin updated user ${user.email}`,
      details: {
        user_id: user.id,
        email: user.email,
        updated_fields: Object.keys(updates),
      },
    });

    const safeUser = await User.findByPk(userId, {
      attributes: { exclude: ["password"] },
    });

    return res
      .status(200)
      .json({ ok: true, message: "User updated", data: { user: safeUser } });
  } catch (error) {
    return res.status(500).json({ ok: false, message: error.message });
  }
};

// Get admin dashboard statistics
exports.getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.count();
    const totalAdmins = await User.count({ where: { role: "ADMIN" } });
    const totalAccounts = await Account.count();
    const totalTransactions = await Transaction.count();

    const recentUsers = await User.findAll({
      attributes: { exclude: ["password"] },
      order: [["created_at", "DESC"]],
      limit: 5,
    });

    res.status(200).json({
      ok: true,
      data: {
        stats: {
          totalUsers,
          totalAdmins,
          totalAccounts,
          totalTransactions,
        },
        recentUsers,
      },
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

// Get all accounts with filters
exports.getAllAccounts = async (req, res) => {
  try {
    const { page = 1, limit = 10, userId = null } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = {};
    if (userId) {
      whereClause.user_id = userId;
    }

    const { count, rows } = await Account.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          attributes: ["id", "full_name", "email"],
          as: "user",
        },
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [["created_at", "DESC"]],
    });

    res.status(200).json({
      ok: true,
      data: {
        accounts: rows,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

// Update account (admin)
exports.updateAccount = async (req, res) => {
  try {
    const { accountId } = req.params;
    const { name, type, balance, currency } = req.body;

    const account = await Account.findByPk(accountId);

    if (!account) {
      return res.status(404).json({
        ok: false,
        message: "Account not found",
      });
    }

    const updates = {};

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({
          ok: false,
          message: "Account name is required",
        });
      }
      updates.name = String(name).trim();
    }

    if (type !== undefined) {
      updates.type = type;
    }

    if (balance !== undefined) {
      const parsedBalance = Number(balance);
      if (Number.isNaN(parsedBalance)) {
        return res.status(400).json({
          ok: false,
          message: "Balance must be a valid number",
        });
      }
      updates.balance = parsedBalance;
    }

    if (currency !== undefined) {
      updates.currency = String(currency).trim().toUpperCase();
    }

    await account.update(updates);

    await createAdminSystemLog({
      req,
      action: "ADMIN_ACCOUNT_UPDATED",
      message: `Admin updated account ${account.name}`,
      details: {
        account_id: account.id,
        user_id: account.user_id,
        updated_fields: Object.keys(updates),
      },
    });

    const updatedAccount = await Account.findByPk(accountId, {
      include: [
        {
          model: User,
          attributes: ["id", "full_name", "email"],
          as: "user",
        },
      ],
    });

    return res.status(200).json({
      ok: true,
      message: "Account updated successfully",
      data: { account: updatedAccount },
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

// Delete account (admin)
exports.deleteAccount = async (req, res) => {
  try {
    const { accountId } = req.params;

    const account = await Account.findByPk(accountId);

    if (!account) {
      return res.status(404).json({
        ok: false,
        message: "Account not found",
      });
    }

    await account.destroy();

    await createAdminSystemLog({
      req,
      action: "ADMIN_ACCOUNT_DELETED",
      message: `Admin deleted account ${account.name}`,
      details: {
        account_id: account.id,
        user_id: account.user_id,
        name: account.name,
      },
    });

    return res.status(200).json({
      ok: true,
      message: "Account deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

// Get user transactions
exports.getUserTransactions = async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const { count, rows } = await Transaction.findAndCountAll({
      where: { user_id: userId },
      include: [
        {
          model: Account,
          attributes: ["id", "name"],
          as: "fromAccount",
        },
        {
          model: Category,
          attributes: ["id", "name"],
          as: "category",
        },
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [["transaction_date", "DESC"]],
    });

    res.status(200).json({
      ok: true,
      data: {
        transactions: rows,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

// Get user recurring payments
exports.getUserRecurringPayments = async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const { count, rows } = await RecurringPayment.findAndCountAll({
      where: { user_id: userId },
      include: [
        {
          model: Account,
          attributes: ["id", "name", "currency"],
          as: "account",
        },
        {
          model: Goal,
          attributes: ["id", "title"],
          as: "goal",
        },
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [["due_date", "ASC"]],
    });

    res.status(200).json({
      ok: true,
      data: {
        recurringPayments: rows,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

// Update user recurring payment (admin)
exports.updateUserRecurringPayment = async (req, res) => {
  try {
    const { userId, id } = req.params;
    const { title, amount, due_date, account_id, goal_id, frequency } =
      req.body;

    const recurringPayment = await RecurringPayment.findOne({
      where: {
        id,
        user_id: userId,
      },
    });

    if (!recurringPayment) {
      return res.status(404).json({
        ok: false,
        message: "recurring payment not found",
      });
    }

    if (account_id !== undefined) {
      const account = await Account.findOne({
        where: {
          id: account_id,
          user_id: userId,
          deleted: false,
        },
      });

      if (!account) {
        return res.status(404).json({
          ok: false,
          message: "account not found",
        });
      }

      recurringPayment.account_id = account_id;
    }

    if (goal_id !== undefined) {
      if (goal_id === null || goal_id === "") {
        recurringPayment.goal_id = null;
      } else {
        const goal = await Goal.findOne({
          where: { id: goal_id, user_id: userId },
        });

        if (!goal) {
          return res.status(404).json({
            ok: false,
            message: "goal not found",
          });
        }

        recurringPayment.goal_id = goal_id;
      }
    }

    if (title !== undefined) {
      recurringPayment.title = title;
    }

    if (amount !== undefined) {
      recurringPayment.amount = Number(Number(amount).toFixed(2));
    }

    if (due_date !== undefined) {
      recurringPayment.due_date = due_date;
    }

    if (frequency !== undefined) {
      recurringPayment.frequency = frequency;
    }

    await recurringPayment.save();

    await createAdminSystemLog({
      req,
      action: "ADMIN_RECURRING_PAYMENT_UPDATED",
      message: `Admin updated recurring payment ${recurringPayment.title}`,
      details: {
        recurring_payment_id: recurringPayment.id,
        user_id: userId,
        updated_fields: Object.keys(req.body || {}),
      },
    });

    const refreshedRecurringPayment = await RecurringPayment.findOne({
      where: {
        id,
        user_id: userId,
      },
      include: [
        { model: Account, as: "account" },
        { model: Goal, as: "goal" },
      ],
    });

    return res.status(200).json({
      ok: true,
      data: refreshedRecurringPayment,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

// Update recurring payment status (admin)
exports.updateUserRecurringStatus = async (req, res) => {
  const dbTransaction = await sequelize.transaction();

  try {
    const { userId, id } = req.params;
    const { status } = req.body;

    const validStatuses = ["COMPLETED", "CANCELLED"];
    if (!validStatuses.includes(status)) {
      await dbTransaction.rollback();
      return res.status(400).json({
        ok: false,
        message: "status must be COMPLETED or CANCELLED",
      });
    }

    const recurringPayment = await RecurringPayment.findOne({
      where: {
        id,
        user_id: userId,
      },
      transaction: dbTransaction,
      lock: dbTransaction.LOCK.UPDATE,
    });

    if (!recurringPayment) {
      await dbTransaction.rollback();
      return res.status(404).json({
        ok: false,
        message: "recurring payment not found",
      });
    }

    if (status === "COMPLETED" && recurringPayment.status !== "COMPLETED") {
      const linkedGoal = recurringPayment.goal_id
        ? await Goal.findByPk(recurringPayment.goal_id, {
            transaction: dbTransaction,
            lock: dbTransaction.LOCK.UPDATE,
          })
        : null;

      if (recurringPayment.goal_id && !linkedGoal) {
        throw new Error("goal not found");
      }

      const goalCategory = linkedGoal
        ? await Category.findOne({
            where: { name: "Goal", type: "EXPENSE" },
            transaction: dbTransaction,
          })
        : null;

      await createTransactionEntry(
        {
          amount: recurringPayment.amount,
          type: "EXPENSE",
          from_account_id: recurringPayment.account_id,
          description: `Recurring payment: ${recurringPayment.title}`,
          category_id: goalCategory?.id || undefined,
          goal_id: linkedGoal?.id || undefined,
          transaction_date: new Date(),
        },
        { dbTransaction, userId },
      );

      if (recurringPayment.frequency === "MONTHLY") {
        await RecurringPayment.create(
          {
            title: recurringPayment.title,
            amount: recurringPayment.amount,
            due_date: getNextMonthlyDueDate(recurringPayment.due_date),
            user_id: userId,
            account_id: recurringPayment.account_id,
            goal_id: recurringPayment.goal_id,
            frequency: recurringPayment.frequency,
            status: "PENDING",
          },
          { transaction: dbTransaction },
        );
      }
    }

    recurringPayment.status = status;
    await recurringPayment.save({ transaction: dbTransaction });

    await dbTransaction.commit();

    const refreshedRecurringPayment = await RecurringPayment.findOne({
      where: {
        id,
        user_id: userId,
      },
      include: [
        { model: Account, as: "account" },
        { model: Goal, as: "goal" },
      ],
    });

    await createAdminSystemLog({
      req,
      action:
        status === "COMPLETED"
          ? "ADMIN_RECURRING_PAYMENT_COMPLETED"
          : "ADMIN_RECURRING_PAYMENT_STATUS_UPDATED",
      message: `Admin updated recurring payment status for ${recurringPayment.title}`,
      details: {
        recurring_payment_id: recurringPayment.id,
        user_id: userId,
        status,
        created_follow_up_payment:
          status === "COMPLETED" && recurringPayment.frequency === "MONTHLY",
      },
    });

    return res.status(200).json({
      ok: true,
      data: refreshedRecurringPayment,
    });
  } catch (error) {
    await dbTransaction.rollback();
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

// Delete user recurring payment (admin)
exports.deleteUserRecurringPayment = async (req, res) => {
  try {
    const { userId, id } = req.params;

    const recurringPayment = await RecurringPayment.findOne({
      where: {
        id,
        user_id: userId,
      },
    });

    if (!recurringPayment) {
      return res.status(404).json({
        ok: false,
        message: "recurring payment not found",
      });
    }

    await recurringPayment.destroy();

    await createAdminSystemLog({
      req,
      action: "ADMIN_RECURRING_PAYMENT_DELETED",
      message: `Admin deleted recurring payment ${recurringPayment.title}`,
      details: {
        recurring_payment_id: recurringPayment.id,
        user_id: userId,
        title: recurringPayment.title,
      },
    });

    return res.status(200).json({
      ok: true,
      message: "Recurring payment deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

// Get user goals
exports.getUserGoals = async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const { count, rows } = await Goal.findAndCountAll({
      where: { user_id: userId },
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [["created_at", "DESC"]],
    });

    res.status(200).json({
      ok: true,
      data: {
        goals: rows,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

// Create user goal (admin)
exports.createUserGoal = async (req, res) => {
  try {
    const { userId } = req.params;
    const { title, description, target_amount, current_amount } = req.body;

    const targetAmount =
      target_amount !== undefined && target_amount !== null
        ? Number(Number(target_amount).toFixed(2))
        : null;
    const currAmount =
      current_amount !== undefined && current_amount !== null
        ? Number(Number(current_amount).toFixed(2))
        : 0;

    if (!targetAmount || targetAmount <= 0) {
      return res.status(400).json({
        ok: false,
        message: "target_amount must be a positive number",
      });
    }

    if (currAmount < 0) {
      return res.status(400).json({
        ok: false,
        message: "current_amount must be zero or positive",
      });
    }

    if (currAmount > targetAmount) {
      return res.status(400).json({
        ok: false,
        message: "current_amount cannot exceed target_amount",
      });
    }

    const goal = await Goal.create({
      title: title.trim(),
      description: description?.trim() || null,
      target_amount: targetAmount,
      current_amount: currAmount,
      user_id: userId,
    });

    await createAdminSystemLog({
      req,
      action: "ADMIN_GOAL_CREATED",
      message: `Admin created goal ${goal.title}`,
      details: {
        goal_id: goal.id,
        user_id: userId,
        title: goal.title,
      },
    });

    return res.status(201).json({
      ok: true,
      data: goal,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

// Update user goal (admin)
exports.updateUserGoal = async (req, res) => {
  try {
    const { userId, id } = req.params;
    const { title, description, target_amount, current_amount } = req.body;

    const goal = await Goal.findOne({
      where: { id, user_id: userId },
    });

    if (!goal) {
      return res.status(404).json({
        ok: false,
        message: "goal not found",
      });
    }

    if (title !== undefined) {
      goal.title = title.trim();
    }

    if (description !== undefined) {
      goal.description = description?.trim() || null;
    }

    if (target_amount !== undefined) {
      const targetAmount = Number(Number(target_amount).toFixed(2));
      if (!targetAmount || targetAmount <= 0) {
        return res.status(400).json({
          ok: false,
          message: "target_amount must be a positive number",
        });
      }
      goal.target_amount = targetAmount;
    }

    if (current_amount !== undefined) {
      const currAmount = Number(Number(current_amount).toFixed(2));
      if (currAmount < 0) {
        return res.status(400).json({
          ok: false,
          message: "current_amount must be zero or positive",
        });
      }
      goal.current_amount = currAmount;
    }

    if (Number(goal.current_amount) > Number(goal.target_amount)) {
      return res.status(400).json({
        ok: false,
        message: "current_amount cannot exceed target_amount",
      });
    }

    await goal.save();

    await createAdminSystemLog({
      req,
      action: "ADMIN_GOAL_UPDATED",
      message: `Admin updated goal ${goal.title}`,
      details: {
        goal_id: goal.id,
        user_id: userId,
        updated_fields: Object.keys(req.body || {}),
      },
    });

    return res.status(200).json({
      ok: true,
      data: goal,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

// Delete user goal (admin)
exports.deleteUserGoal = async (req, res) => {
  try {
    const { userId, id } = req.params;

    const goal = await Goal.findOne({
      where: { id, user_id: userId },
    });

    if (!goal) {
      return res.status(404).json({
        ok: false,
        message: "goal not found",
      });
    }

    await goal.destroy();

    await createAdminSystemLog({
      req,
      action: "ADMIN_GOAL_DELETED",
      message: `Admin deleted goal ${goal.title}`,
      details: {
        goal_id: goal.id,
        user_id: userId,
        title: goal.title,
      },
    });

    return res.status(200).json({
      ok: true,
      message: "Goal deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

// Get system activity
exports.getSystemActivity = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const dateFrom = new Date();
    dateFrom.setDate(dateFrom.getDate() - parseInt(days));

    const newUsers = await User.findAll({
      where: {
        created_at: { [Op.gte]: dateFrom },
      },
      attributes: ["id", "full_name", "email", "created_at"],
      order: [["created_at", "DESC"]],
    });

    const recentTransactions = await Transaction.findAll({
      where: {
        created_at: { [Op.gte]: dateFrom },
      },
      limit: 10,
      order: [["created_at", "DESC"]],
      include: [
        {
          model: User,
          attributes: ["id", "full_name", "email"],
          as: "user",
        },
      ],
    });

    res.status(200).json({
      ok: true,
      data: {
        newUsersCount: newUsers.length,
        newUsers,
        recentTransactions,
      },
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

// Get admin system logs
exports.getSystemLogs = async (req, res) => {
  try {
    const { page = 1, limit = 10, level = "", search = "" } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    const where = {};
    if (["INFO", "WARNING", "ERROR"].includes(String(level).toUpperCase())) {
      where.level = String(level).toUpperCase();
    }

    if (search) {
      where[Op.or] = [
        { action: { [Op.like]: `%${search}%` } },
        { message: { [Op.like]: `%${search}%` } },
      ];
    }

    const { count, rows } = await AdminSystemLog.findAndCountAll({
      where,
      include: [
        {
          model: User,
          as: "actor",
          attributes: ["id", "full_name", "email"],
        },
      ],
      limit: Number(limit),
      offset,
      order: [["created_at", "DESC"]],
    });

    return res.status(200).json({
      ok: true,
      data: {
        logs: rows,
        pagination: {
          total: count,
          page: Number(page),
          limit: Number(limit),
          pages: Math.ceil(count / Number(limit) || 1),
        },
      },
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

// Get admin system log detail
exports.getSystemLogById = async (req, res) => {
  try {
    const { logId } = req.params;

    const log = await AdminSystemLog.findByPk(logId, {
      include: [
        {
          model: User,
          as: "actor",
          attributes: ["id", "full_name", "email"],
        },
      ],
    });

    if (!log) {
      return res.status(404).json({
        ok: false,
        message: "Log not found",
      });
    }

    return res.status(200).json({
      ok: true,
      data: { log },
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

// Broadcast telegram message to all users with enabled telegram
exports.broadcastTelegramMessage = async (req, res) => {
  try {
    const message = String(req.body?.message || "").trim();

    if (!message) {
      return res.status(400).json({
        ok: false,
        message: "Message is required",
      });
    }

    if (message.length > 4000) {
      return res.status(400).json({
        ok: false,
        message: "Message is too long (max 4000 characters)",
      });
    }

    const users = await User.findAll({
      where: {
        role: "USER",
        telegram_enabled: true,
        telegram_chat_id: {
          [Op.ne]: null,
        },
      },
      attributes: ["id", "full_name", "email", "telegram_chat_id"],
      order: [["id", "ASC"]],
    });

    let sentCount = 0;
    const failedUsers = [];

    for (const user of users) {
      const telegramResult = await sendTelegramMessage(
        message,
        user.telegram_chat_id,
      );

      if (telegramResult.sent) {
        sentCount += 1;
      } else {
        failedUsers.push({
          user_id: user.id,
          email: user.email,
          reason: telegramResult.reason || "unknown",
        });
      }
    }

    const level = failedUsers.length > 0 ? "WARNING" : "INFO";
    await createAdminSystemLog({
      req,
      level,
      action: "ADMIN_TELEGRAM_BROADCAST",
      message: `Telegram broadcast sent to ${sentCount}/${users.length} users`,
      details: {
        totalCandidates: users.length,
        sentCount,
        failedCount: failedUsers.length,
        failedUsers,
        messagePreview: message.slice(0, 200),
      },
    });

    return res.status(200).json({
      ok: true,
      message: "Telegram broadcast completed",
      data: {
        totalCandidates: users.length,
        sentCount,
        failedCount: failedUsers.length,
      },
    });
  } catch (error) {
    await createAdminSystemLog({
      req,
      level: "ERROR",
      action: "ADMIN_TELEGRAM_BROADCAST",
      message: "Telegram broadcast failed",
      details: {
        error: error.message,
      },
    });

    return res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};
