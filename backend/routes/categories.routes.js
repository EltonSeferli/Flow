const express = require("express");
const { getCategories } = require("../controllers/categories.controller");
const authMiddleware = require("../middlewares/auth.middleware");

const router = express.Router();

router.use(authMiddleware);

router.get("/", getCategories);

module.exports = router;
