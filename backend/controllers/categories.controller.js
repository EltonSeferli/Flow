const { Op } = require("sequelize");
const { Category } = require("../models");
const { createAuditLog } = require("../utils/auditLog");

const normalizeCategoryName = (value) =>
  String(value || "")
    .trim()
    .replace(/\s+/g, " ");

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

const getAdminCategories = async (req, res) => {
  try {
    const categories = await Category.findAll({
      where: {
        is_system: true,
      },
      order: [
        ["type", "ASC"],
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

const createCategory = async (req, res) => {
  try {
    const name = normalizeCategoryName(req.body?.name);
    const type = String(req.body?.type || "").toUpperCase();

    if (!name) {
      return res.status(400).json({
        ok: false,
        message: "name is required",
      });
    }

    if (!["INCOME", "EXPENSE"].includes(type)) {
      return res.status(400).json({
        ok: false,
        message: "type must be INCOME or EXPENSE",
      });
    }

    const existingCategory = await Category.findOne({
      where: {
        is_system: true,
        type,
        name: {
          [Op.like]: name,
        },
      },
    });

    if (existingCategory) {
      return res.status(409).json({
        ok: false,
        message: "Category already exists",
      });
    }

    const category = await Category.create({
      name,
      type,
      is_system: true,
      user_id: null,
    });

    await createAuditLog({
      req,
      action: "CATEGORY_CREATED",
      message: `Category created: ${category.name}`,
      details: {
        category_id: category.id,
        name: category.name,
        type: category.type,
        is_system: category.is_system,
      },
    });

    return res.status(201).json({
      ok: true,
      data: category,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

const updateCategory = async (req, res) => {
  try {
    console.log(
      "updateCategory called by user:",
      req?.user?.id,
      "params:",
      req.params,
      "body:",
      req.body,
    );
    const categoryId = req.params?.id;
    const name = normalizeCategoryName(req.body?.name);
    const type = String(req.body?.type || "").toUpperCase();

    if (!categoryId) {
      return res.status(400).json({ ok: false, message: "id is required" });
    }

    if (!name) {
      return res.status(400).json({ ok: false, message: "name is required" });
    }

    if (!["INCOME", "EXPENSE"].includes(type)) {
      return res
        .status(400)
        .json({ ok: false, message: "type must be INCOME or EXPENSE" });
    }

    const category = await Category.findOne({
      where: { id: categoryId, is_system: true },
    });

    if (!category) {
      return res.status(404).json({ ok: false, message: "Category not found" });
    }

    const existingCategory = await Category.findOne({
      where: {
        is_system: true,
        type,
        name: { [Op.like]: name },
        id: { [Op.ne]: category.id },
      },
    });

    if (existingCategory) {
      return res
        .status(409)
        .json({ ok: false, message: "Category already exists" });
    }

    category.name = name;
    category.type = type;

    await category.save();

    await createAuditLog({
      req,
      action: "CATEGORY_UPDATED",
      message: `Category updated: ${category.name}`,
      details: {
        category_id: category.id,
        name: category.name,
        type: category.type,
        is_system: category.is_system,
      },
    });

    return res.status(200).json({ ok: true, data: category });
  } catch (error) {
    console.error(
      "updateCategory error:",
      error && error.stack ? error.stack : error,
    );
    return res
      .status(500)
      .json({ ok: false, message: "Internal server error" });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const categoryId = req.params?.id;

    if (!categoryId) {
      return res.status(400).json({ ok: false, message: "id is required" });
    }

    const category = await Category.findOne({
      where: { id: categoryId, is_system: true },
    });

    if (!category) {
      return res.status(404).json({ ok: false, message: "Category not found" });
    }

    const categoryName = category.name;
    await category.destroy();

    await createAuditLog({
      req,
      action: "CATEGORY_DELETED",
      message: `Category deleted: ${categoryName}`,
      details: {
        category_id: categoryId,
        name: categoryName,
        type: category.type,
      },
    });

    return res.status(200).json({ ok: true, message: "Category deleted" });
  } catch (error) {
    console.error(
      "deleteCategory error:",
      error && error.stack ? error.stack : error,
    );
    return res
      .status(500)
      .json({ ok: false, message: "Internal server error" });
  }
};

module.exports = {
  getCategories,
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
