const { Op } = require("sequelize");
const ExcelJS = require("exceljs");
const {
  sequelize,
  Transaction,
  Account,
  Category,
  Goal,
  MonthlyFinancialSummary,
  ExchangeRate,
} = require("../models");
const { createAuditLog } = require("../utils/auditLog");

const parseAmount = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) {
    return null;
  }
  return Number(number.toFixed(2));
};

const normalizeCurrencyCode = (value) => {
  return String(value || "AZN")
    .toUpperCase()
    .trim();
};

const getPreferredBaseCurrency = () => {
  return normalizeCurrencyCode(process.env.EXCHANGE_RATE_BASE || "USD");
};

const resolveRateAgainstBase = async ({
  currencyCode,
  baseCurrency,
  ratesMap,
  dbTransaction,
}) => {
  const normalizedCode = normalizeCurrencyCode(currencyCode);

  if (normalizedCode === baseCurrency) {
    return 1;
  }

  if (ratesMap.has(normalizedCode)) {
    return ratesMap.get(normalizedCode);
  }

  const reverseRate = await ExchangeRate.findOne({
    where: {
      base_currency: normalizedCode,
      target_currency: baseCurrency,
    },
    order: [["updatedAt", "DESC"]],
    transaction: dbTransaction,
  });

  const reverseValue = Number(reverseRate?.rate);

  if (!Number.isFinite(reverseValue) || reverseValue <= 0) {
    return null;
  }

  return 1 / reverseValue;
};

const getTransferConversionRate = async ({
  fromCurrency,
  toCurrency,
  dbTransaction,
}) => {
  const normalizedFrom = normalizeCurrencyCode(fromCurrency);
  const normalizedTo = normalizeCurrencyCode(toCurrency);

  if (normalizedFrom === normalizedTo) {
    return 1;
  }

  const baseCurrency = getPreferredBaseCurrency();
  const rates = await ExchangeRate.findAll({
    where: { base_currency: baseCurrency },
    order: [["updatedAt", "DESC"]],
    transaction: dbTransaction,
  });

  const ratesMap = new Map();

  rates.forEach((item) => {
    const code = normalizeCurrencyCode(item.target_currency);
    const rateValue = Number(item.rate);

    if (!ratesMap.has(code) && Number.isFinite(rateValue) && rateValue > 0) {
      ratesMap.set(code, rateValue);
    }
  });

  const fromRate = await resolveRateAgainstBase({
    currencyCode: normalizedFrom,
    baseCurrency,
    ratesMap,
    dbTransaction,
  });
  const toRate = await resolveRateAgainstBase({
    currencyCode: normalizedTo,
    baseCurrency,
    ratesMap,
    dbTransaction,
  });

  if (!fromRate || !toRate) {
    throw new Error(
      `exchange rate not found for transfer ${normalizedFrom}->${normalizedTo}`,
    );
  }

  return toRate / fromRate;
};

const buildTransactionWhere = (query = {}, userId) => {
  const where = {
    user_id: userId,
  };

  if (query.type) {
    where.type = query.type;
  }

  if (query.category_id) {
    where.category_id = query.category_id;
  }

  if (query.account_id) {
    const accountId = Number(query.account_id);
    where[Op.or] = [
      { from_account_id: accountId },
      { to_account_id: accountId },
    ];
  }

  return where;
};

const buildTransactionExportRows = (transactions = []) =>
  transactions.map((item) => {
    const currency =
      item.fromAccount?.currency || item.toAccount?.currency || "AZN";
    const amount = Number(item.amount || 0);
    const signedAmount = item.type === "EXPENSE" ? -amount : amount;

    return {
      date: item.transaction_date,
      description: item.description || item.type,
      type: item.type,
      fromAccount: item.fromAccount?.name || "-",
      toAccount: item.toAccount?.name || "-",
      category: item.category?.name || item.type,
      amount: Number(signedAmount.toFixed(2)),
      currency,
    };
  });

const resolveMonthYear = (value) => {
  const date = value ? new Date(value) : new Date();

  if (Number.isNaN(date.getTime())) {
    throw new Error("transaction_date is invalid");
  }

  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
};

const applyMonthlySummaryChange = async ({
  userId,
  transactionType,
  amount,
  monthYear,
  dbTransaction,
}) => {
  if (!userId || !["INCOME", "EXPENSE"].includes(transactionType)) {
    return;
  }

  const summary = await MonthlyFinancialSummary.findOne({
    where: {
      user_id: userId,
      month_year: monthYear,
    },
    transaction: dbTransaction,
    lock: dbTransaction.LOCK.UPDATE,
  });

  if (!summary) {
    const totalIncome = transactionType === "INCOME" ? amount : 0;
    const totalExpense = transactionType === "EXPENSE" ? amount : 0;

    await MonthlyFinancialSummary.create(
      {
        user_id: userId,
        month_year: monthYear,
        total_income: Number(totalIncome.toFixed(2)),
        total_expense: Number(totalExpense.toFixed(2)),
        net_savings: Number((totalIncome - totalExpense).toFixed(2)),
      },
      { transaction: dbTransaction },
    );

    return;
  }

  const nextIncome =
    Number(summary.total_income) + (transactionType === "INCOME" ? amount : 0);
  const nextExpense =
    Number(summary.total_expense) +
    (transactionType === "EXPENSE" ? amount : 0);

  await summary.update(
    {
      total_income: Number(nextIncome.toFixed(2)),
      total_expense: Number(nextExpense.toFixed(2)),
      net_savings: Number((nextIncome - nextExpense).toFixed(2)),
    },
    { transaction: dbTransaction },
  );
};

const createTransactionEntry = async (payload, options = {}) => {
  const amount = parseAmount(payload.amount);
  if (!amount) {
    throw new Error("amount must be a positive number");
  }

  const validTypes = ["INCOME", "EXPENSE", "TRANSFER"];
  if (!validTypes.includes(payload.type)) {
    throw new Error("type must be INCOME, EXPENSE or TRANSFER");
  }

  const startedHere = !options.dbTransaction;
  const dbTransaction =
    options.dbTransaction || (await sequelize.transaction());

  try {
    let category = null;
    if (payload.category_id) {
      category = await Category.findByPk(payload.category_id, {
        transaction: dbTransaction,
      });
      if (!category) {
        throw new Error("category not found");
      }

      if (
        options.userId &&
        !category.is_system &&
        Number(category.user_id) !== Number(options.userId)
      ) {
        throw new Error("category not found");
      }
    }

    let goal = null;
    if (payload.goal_id) {
      goal = await Goal.findOne({
        where: {
          id: payload.goal_id,
          ...(options.userId ? { user_id: options.userId } : {}),
        },
        transaction: dbTransaction,
        lock: dbTransaction.LOCK.UPDATE,
      });

      if (!goal) {
        throw new Error("goal not found");
      }
    }

    let fromAccount = null;
    let toAccount = null;

    if (payload.from_account_id) {
      fromAccount = await Account.findByPk(payload.from_account_id, {
        transaction: dbTransaction,
        lock: dbTransaction.LOCK.UPDATE,
      });
      if (!fromAccount) {
        throw new Error("from account not found");
      }

      if (
        options.userId &&
        Number(fromAccount.user_id) !== Number(options.userId)
      ) {
        throw new Error("from account not found");
      }
    }

    if (payload.to_account_id) {
      toAccount = await Account.findByPk(payload.to_account_id, {
        transaction: dbTransaction,
        lock: dbTransaction.LOCK.UPDATE,
      });
      if (!toAccount) {
        throw new Error("to account not found");
      }

      if (
        options.userId &&
        Number(toAccount.user_id) !== Number(options.userId)
      ) {
        throw new Error("to account not found");
      }
    }

    if (payload.type === "INCOME") {
      if (!toAccount) {
        throw new Error("to_account_id is required for INCOME");
      }
      if (category && category.type !== "INCOME") {
        throw new Error("category type must be INCOME");
      }
      const nextBalance = Number(toAccount.balance) + amount;
      await toAccount.update(
        { balance: Number(nextBalance.toFixed(2)) },
        { transaction: dbTransaction },
      );
    }

    if (payload.type === "EXPENSE") {
      if (!fromAccount) {
        throw new Error("from_account_id is required for EXPENSE");
      }
      if (category && category.type !== "EXPENSE") {
        throw new Error("category type must be EXPENSE");
      }

      if (category && category.name === "Goal" && !goal) {
        throw new Error("goal_id is required for Goal category");
      }

      const nextBalance = Number(fromAccount.balance) - amount;
      await fromAccount.update(
        { balance: Number(nextBalance.toFixed(2)) },
        { transaction: dbTransaction },
      );

      if (goal) {
        const nextGoalAmount = Number(goal.current_amount) + amount;
        if (nextGoalAmount > Number(goal.target_amount)) {
          throw new Error("goal progress cannot exceed target amount");
        }

        await goal.update(
          { current_amount: Number(nextGoalAmount.toFixed(2)) },
          { transaction: dbTransaction },
        );
      }
    }

    if (payload.type === "TRANSFER") {
      if (!fromAccount || !toAccount) {
        throw new Error(
          "from_account_id and to_account_id are required for TRANSFER",
        );
      }
      if (Number(fromAccount.id) === Number(toAccount.id)) {
        throw new Error("from_account_id and to_account_id cannot be same");
      }

      const conversionRate = await getTransferConversionRate({
        fromCurrency: fromAccount.currency,
        toCurrency: toAccount.currency,
        dbTransaction,
      });

      const creditedAmount = Number((amount * conversionRate).toFixed(2));

      const nextFromBalance = Number(fromAccount.balance) - amount;
      const nextToBalance = Number(toAccount.balance) + creditedAmount;

      await fromAccount.update(
        { balance: Number(nextFromBalance.toFixed(2)) },
        { transaction: dbTransaction },
      );
      await toAccount.update(
        { balance: Number(nextToBalance.toFixed(2)) },
        { transaction: dbTransaction },
      );
    }

    const createdTransaction = await Transaction.create(
      {
        amount,
        type: payload.type,
        user_id: options.userId || null,
        category_id: payload.category_id || null,
        goal_id: payload.goal_id || null,
        from_account_id: payload.from_account_id || null,
        to_account_id: payload.to_account_id || null,
        description: payload.description || null,
        transaction_date: payload.transaction_date || new Date(),
      },
      { transaction: dbTransaction },
    );

    if (options.userId && ["INCOME", "EXPENSE"].includes(payload.type)) {
      await applyMonthlySummaryChange({
        userId: options.userId,
        transactionType: payload.type,
        amount,
        monthYear: resolveMonthYear(payload.transaction_date),
        dbTransaction,
      });
    }

    if (startedHere) {
      await dbTransaction.commit();
    }

    return createdTransaction;
  } catch (error) {
    if (startedHere) {
      await dbTransaction.rollback();
    }
    throw error;
  }
};

const getTransactions = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    const where = buildTransactionWhere(req.query, req.user.id);

    const { rows: transactions, count: totalItems } =
      await Transaction.findAndCountAll({
        where,
        include: [
          { model: Category, as: "category" },
          { model: Goal, as: "goal" },
          { model: Account, as: "fromAccount" },
          { model: Account, as: "toAccount" },
        ],
        order: [["transaction_date", "DESC"]],
        limit,
        offset,
      });

    const totalPages = Math.max(1, Math.ceil(totalItems / limit));

    return res.status(200).json({
      ok: true,
      data: {
        items: transactions,
        pagination: {
          page,
          limit,
          totalItems,
          totalPages,
          hasPrevPage: page > 1,
          hasNextPage: page < totalPages,
        },
      },
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

const EXPORT_ROW_LIMIT = 10_000;

const exportTransactions = async (req, res) => {
  try {
    const where = buildTransactionWhere(req.query, req.user.id);

    const transactions = await Transaction.findAll({
      where,
      include: [
        { model: Category, as: "category" },
        { model: Goal, as: "goal" },
        { model: Account, as: "fromAccount" },
        { model: Account, as: "toAccount" },
      ],
      order: [["transaction_date", "DESC"]],
      limit: EXPORT_ROW_LIMIT,
    });

    const exportRows = buildTransactionExportRows(transactions);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "FinanceX";
    workbook.created = new Date();
    workbook.modified = new Date();

    const worksheet = workbook.addWorksheet("Transactions", {
      views: [{ state: "frozen", ySplit: 1 }],
    });

    worksheet.columns = [
      { header: "Date", key: "date", width: 15 },
      { header: "Description", key: "description", width: 32 },
      { header: "Type", key: "type", width: 14 },
      { header: "From Account", key: "fromAccount", width: 22 },
      { header: "To Account", key: "toAccount", width: 22 },
      { header: "Category", key: "category", width: 22 },
      { header: "Amount", key: "amount", width: 16 },
      { header: "Currency", key: "currency", width: 12 },
    ];

    worksheet.addRows(
      exportRows.map((row) => ({
        ...row,
        date: new Date(row.date),
      })),
    );

    worksheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1F2C8B" },
      };
      cell.alignment = { vertical: "middle", horizontal: "center" };
    });

    worksheet.getColumn("date").numFmt = "dd mmm yyyy";
    worksheet.getColumn("amount").numFmt = "#,##0.00;[Red]-#,##0.00";

    worksheet.eachRow((row, rowNumber) => {
      row.height = rowNumber === 1 ? 22 : 20;
      if (rowNumber > 1) {
        row.eachCell((cell, colNumber) => {
          cell.alignment = {
            vertical: "middle",
            horizontal: colNumber === 7 ? "right" : "left",
          };
          if (rowNumber % 2 === 0) {
            cell.fill = {
              type: "pattern",
              pattern: "solid",
              fgColor: { argb: "FFF8FAFF" },
            };
          }
        });
      }
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const stamp = new Date().toISOString().slice(0, 10);

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=transactions-export-${stamp}.xlsx`,
    );

    return res.status(200).send(Buffer.from(buffer));
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

const createTransaction = async (req, res) => {
  try {
    const createdTransaction = await createTransactionEntry(req.body, {
      userId: req.user.id,
    });

    const fullTransaction = await Transaction.findByPk(createdTransaction.id, {
      include: [
        { model: Category, as: "category" },
        { model: Goal, as: "goal" },
        { model: Account, as: "fromAccount" },
        { model: Account, as: "toAccount" },
      ],
    });

    await createAuditLog({
      req,
      action: "TRANSACTION_CREATED",
      message: `Transaction created: ${createdTransaction.type}`,
      details: {
        transaction_id: createdTransaction.id,
        type: createdTransaction.type,
        amount: createdTransaction.amount,
        category_id: createdTransaction.category_id,
        goal_id: createdTransaction.goal_id,
        from_account_id: createdTransaction.from_account_id,
        to_account_id: createdTransaction.to_account_id,
      },
    });

    return res.status(201).json({
      ok: true,
      data: fullTransaction,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

module.exports = {
  getTransactions,
  exportTransactions,
  createTransaction,
  createTransactionEntry,
};
