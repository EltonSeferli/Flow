const { Op, fn, col } = require("sequelize");
const { Transaction, Category } = require("../models");

const getMonthRange = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0);
  return { start, end };
};

const getLastMonths = (count = 6) => {
  const now = new Date();
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - (count - 1 - index),
      1,
    );
    return {
      date,
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      label: date.toLocaleString("en-US", { month: "short" }).toUpperCase(),
    };
  });
};

const getMonthlySummary = async (req, res) => {
  try {
    const { start, end } = getMonthRange();

    const rows = await Transaction.findAll({
      attributes: [
        "type",
        [fn("COALESCE", fn("SUM", col("amount")), 0), "total"],
      ],
      where: {
        type: { [Op.in]: ["INCOME", "EXPENSE"] },
        transaction_date: {
          [Op.gte]: start,
          [Op.lt]: end,
        },
      },
      group: ["type"],
      raw: true,
    });

    const summary = {
      income: 0,
      expense: 0,
    };

    for (const row of rows) {
      if (row.type === "INCOME") {
        summary.income = Number(Number(row.total).toFixed(2));
      }
      if (row.type === "EXPENSE") {
        summary.expense = Number(Number(row.total).toFixed(2));
      }
    }

    return res.status(200).json({
      ok: true,
      data: summary,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

const getCategoryBreakdown = async (req, res) => {
  try {
    const type = (req.query.type || "EXPENSE").toUpperCase();
    if (!["INCOME", "EXPENSE"].includes(type)) {
      return res.status(400).json({
        ok: false,
        message: "type query must be INCOME or EXPENSE",
      });
    }

    const rows = await Transaction.findAll({
      attributes: [
        [col("category.id"), "category_id"],
        [col("category.name"), "category_name"],
        [fn("SUM", col("Transaction.amount")), "total_amount"],
      ],
      include: [
        {
          model: Category,
          as: "category",
          attributes: [],
          required: true,
        },
      ],
      where: { type },
      group: ["category.id", "category.name"],
      raw: true,
    });

    const totalAmount = rows.reduce(
      (sum, row) => sum + Number(row.total_amount),
      0,
    );

    const breakdown = rows.map((row) => {
      const categoryTotal = Number(row.total_amount);
      const percentage =
        totalAmount === 0
          ? 0
          : Number(((categoryTotal / totalAmount) * 100).toFixed(2));

      return {
        category_id: row.category_id,
        category_name: row.category_name,
        total_amount: Number(categoryTotal.toFixed(2)),
        percentage,
      };
    });

    return res.status(200).json({
      ok: true,
      data: {
        type,
        total_amount: Number(totalAmount.toFixed(2)),
        breakdown,
      },
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

const getCashFlowTrend = async (req, res) => {
  try {
    const months = getLastMonths(6);
    const firstMonth = months[0].date;
    const now = new Date();
    const monthEnd = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      1,
      0,
      0,
      0,
      0,
    );

    const rows = await Transaction.findAll({
      attributes: ["type", "amount", "transaction_date"],
      where: {
        type: { [Op.in]: ["INCOME", "EXPENSE"] },
        transaction_date: {
          [Op.gte]: firstMonth,
          [Op.lt]: monthEnd,
        },
      },
      raw: true,
    });

    const totalsByMonth = new Map(
      months.map((month) => [
        month.key,
        {
          month_key: month.key,
          month_label: month.label,
          income: 0,
          expense: 0,
        },
      ]),
    );

    for (const row of rows) {
      const date = new Date(row.transaction_date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const bucket = totalsByMonth.get(monthKey);

      if (!bucket) {
        continue;
      }

      if (row.type === "INCOME") {
        bucket.income += Number(row.amount);
      }

      if (row.type === "EXPENSE") {
        bucket.expense += Number(row.amount);
      }
    }

    const trend = Array.from(totalsByMonth.values()).map((item) => ({
      ...item,
      income: Number(item.income.toFixed(2)),
      expense: Number(item.expense.toFixed(2)),
    }));

    return res.status(200).json({
      ok: true,
      data: {
        trend,
      },
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

module.exports = {
  getMonthlySummary,
  getCategoryBreakdown,
  getCashFlowTrend,
};
