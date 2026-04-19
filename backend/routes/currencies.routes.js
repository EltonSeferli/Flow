const express = require("express");
const authMiddleware = require("../middlewares/auth.middleware");
const {
  convertCurrency,
  getCurrencies,
  getPopularCurrencies,
} = require("../controllers/currencies.controller");

const router = express.Router();

router.use(authMiddleware);
router.get("/currencies", getCurrencies);
router.get("/popularCurrencies", getPopularCurrencies);
router.post("/currencies/convert", convertCurrency);

module.exports = router;
