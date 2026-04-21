const { Op } = require("sequelize");
const { Category } = require("../models");

const getCategories = async (req, res) => {
  try {
    const type = req.query.type; // Optional: filter by INCOME or EXPENSE

    const where = {
      [Op.or]: [{ is_system: true }, { user_id: req.user.id }],
    };
    if (type) {
      where.type = type;
    }

    const categories = await Category.findAll({
      where,
      order: [
        ["is_system", "DESC"],
        ["name", "ASC"],
      ],
    });

    return res.status(200).json({
      ok: true,
      data: categories,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  getCategories,
};
