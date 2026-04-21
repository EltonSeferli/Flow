const { ExchangeRate } = require("../models");
const currencyCodes = require("currency-codes");
const countries = require("i18n-iso-countries");
const enLocale = require("i18n-iso-countries/langs/en.json");

countries.registerLocale(enLocale);

const FALLBACK_POPULAR_CODES = [
  "AZN",
  "USD",
  "EUR",
  "GBP",
  "TRY",
  "RUB",
  "AED",
  "SAR",
  "CNY",
  "JPY",
];

const FALLBACK_ALL_CODES = [
  ...FALLBACK_POPULAR_CODES,
  "CAD",
  "AUD",
  "CHF",
  "SEK",
  "NOK",
  "DKK",
  "PLN",
  "KZT",
  "UAH",
  "GEL",
  "INR",
  "PKR",
  "KRW",
  "SGD",
  "MYR",
  "THB",
  "BRL",
  "ZAR",
  "BTC",
  "ETH",
  "ADA",
];

const PRIMARY_COUNTRY_CODE_BY_CURRENCY = {
  AZN: "AZ",
  USD: "US",
  EUR: "EU",
  GBP: "GB",
  TRY: "TR",
  RUB: "RU",
  AED: "AE",
  SAR: "SA",
  CNY: "CN",
  JPY: "JP",
  CAD: "CA",
  AUD: "AU",
  CHF: "CH",
  SEK: "SE",
  NOK: "NO",
  DKK: "DK",
  PLN: "PL",
  KZT: "KZ",
  UAH: "UA",
  GEL: "GE",
  INR: "IN",
  PKR: "PK",
  KRW: "KR",
  SGD: "SG",
  MYR: "MY",
  THB: "TH",
  BRL: "BR",
  ZAR: "ZA",
};

const COUNTRY_NAME_ALIASES = {
  "Russian Federation (The)": "RU",
  "Korea (The Republic of)": "KR",
  "Korea, Republic of": "KR",
  "Iran (Islamic Republic of)": "IR",
  "Iran, Islamic Republic of": "IR",
  "Viet Nam": "VN",
  "Taiwan, Province of China": "TW",
  "Tanzania, United Republic of": "TZ",
  "Moldova, Republic of": "MD",
  "Venezuela (Bolivarian Republic of)": "VE",
};

const toFlagEmoji = (countryCode) => {
  const normalizedCode = String(countryCode || "")
    .toUpperCase()
    .trim();

  if (!/^[A-Z]{2}$/.test(normalizedCode)) {
    return null;
  }

  return Array.from(normalizedCode)
    .map((char) => String.fromCodePoint(char.charCodeAt(0) + 127397))
    .join("");
};

const normalizeCountryName = (countryName) => {
  return String(countryName || "")
    .replace(/\(The\)/gi, "")
    .replace(/\s+/g, " ")
    .trim();
};

const resolveCountryCode = (countryName) => {
  const rawName = String(countryName || "").trim();

  if (!rawName) {
    return null;
  }

  if (COUNTRY_NAME_ALIASES[rawName]) {
    return COUNTRY_NAME_ALIASES[rawName];
  }

  const direct = countries.getAlpha2Code(rawName, "en");

  if (direct) {
    return direct;
  }

  const normalized = normalizeCountryName(rawName);

  if (COUNTRY_NAME_ALIASES[normalized]) {
    return COUNTRY_NAME_ALIASES[normalized];
  }

  return countries.getAlpha2Code(normalized, "en") || null;
};

const getCountryCodeForCurrency = (currencyCode, countryNames) => {
  const normalizedCode = String(currencyCode || "").toUpperCase();

  if (PRIMARY_COUNTRY_CODE_BY_CURRENCY[normalizedCode]) {
    return PRIMARY_COUNTRY_CODE_BY_CURRENCY[normalizedCode];
  }

  if (!Array.isArray(countryNames)) {
    return null;
  }

  for (const countryName of countryNames) {
    const countryCode = resolveCountryCode(countryName);

    if (countryCode) {
      return countryCode;
    }
  }

  return null;
};

const getCountryNamesForCurrency = (currencyCode) => {
  const normalizedCode = String(currencyCode || "").toUpperCase();
  const info = currencyCodes.code(normalizedCode);

  if (!info || !Array.isArray(info.countries) || info.countries.length === 0) {
    return [];
  }

  return info.countries;
};

const mapRateToCurrency = (item) => {
  const code = String(item.target_currency || "").toUpperCase();
  const countryNames = getCountryNamesForCurrency(code);
  const countryCode = getCountryCodeForCurrency(code, countryNames);

  return {
    code,
    countryNames,
    countryName: countryNames[0] || null,
    countryCode,
    flagEmoji: toFlagEmoji(countryCode),
    baseCurrency: item.base_currency,
    rate: item.rate == null ? null : Number(item.rate),
    timeLastUpdateUnix: item.time_last_update_unix,
    timeLastUpdateUtc: item.time_last_update_utc,
    isPopular: Boolean(item.is_popular),
  };
};

const mapFallbackCurrency = (code) => {
  const normalizedCode = String(code || "").toUpperCase();
  const countryNames = getCountryNamesForCurrency(normalizedCode);
  const countryCode = getCountryCodeForCurrency(normalizedCode, countryNames);

  return {
    countryNames,
    countryName: countryNames[0] || null,
    countryCode,
    flagEmoji: toFlagEmoji(countryCode),
    code: normalizedCode,
    baseCurrency: "USD",
    rate: null,
    timeLastUpdateUnix: null,
    timeLastUpdateUtc: null,
    isPopular: FALLBACK_POPULAR_CODES.includes(normalizedCode),
  };
};

const dedupeByCurrencyCode = (items) => {
  const map = new Map();

  items.forEach((item) => {
    const key = String(item?.code || "").toUpperCase();

    if (!key) {
      return;
    }

    const current = map.get(key);

    if (!current) {
      map.set(key, item);
      return;
    }

    if (!current.isPopular && item.isPopular) {
      map.set(key, item);
    }
  });

  return Array.from(map.values());
};

const sortCurrencies = (items) => {
  return [...items].sort((a, b) => {
    if (a.isPopular !== b.isPopular) {
      return a.isPopular ? -1 : 1;
    }

    return String(a.code).localeCompare(String(b.code));
  });
};

const getPreferredBaseCurrency = () => {
  return String(process.env.EXCHANGE_RATE_BASE || "USD")
    .toUpperCase()
    .trim();
};

const normalizeCurrencyCode = (value) => {
  return String(value || "")
    .toUpperCase()
    .trim();
};

const roundAmount = (value) => {
  return Number(Number(value).toFixed(6));
};

const resolveRateAgainstBase = async (currencyCode, baseCurrency, ratesMap) => {
  const normalizedCode = normalizeCurrencyCode(currencyCode);

  if (!normalizedCode) {
    return null;
  }

  if (normalizedCode === baseCurrency) {
    return 1;
  }

  if (ratesMap.has(normalizedCode)) {
    return ratesMap.get(normalizedCode);
  }

  const reversePair = await ExchangeRate.findOne({
    where: {
      base_currency: normalizedCode,
      target_currency: baseCurrency,
    },
    order: [["updatedAt", "DESC"]],
  });

  if (!reversePair || !Number(reversePair.rate)) {
    return null;
  }

  return 1 / Number(reversePair.rate);
};

const convertCurrency = async (req, res) => {
  try {
    const fromCurrency = normalizeCurrencyCode(req.body?.fromCurrency);
    const toCurrency = normalizeCurrencyCode(req.body?.toCurrency);
    const amount = Number(req.body?.amount);

    if (!fromCurrency || !toCurrency) {
      return res.status(400).json({
        ok: false,
        message: "fromCurrency and toCurrency are required.",
      });
    }

    if (!Number.isFinite(amount) || amount < 0) {
      return res.status(400).json({
        ok: false,
        message: "amount must be a non-negative number.",
      });
    }

    if (fromCurrency === toCurrency) {
      return res.status(200).json({
        ok: true,
        data: {
          fromCurrency,
          toCurrency,
          amount: roundAmount(amount),
          convertedAmount: roundAmount(amount),
          rate: 1,
          baseCurrency: fromCurrency,
          updatedAt: null,
        },
      });
    }

    const baseCurrency = getPreferredBaseCurrency();

    const rates = await ExchangeRate.findAll({
      where: { base_currency: baseCurrency },
      order: [["updatedAt", "DESC"]],
    });

    const ratesMap = new Map();

    rates.forEach((item) => {
      const code = normalizeCurrencyCode(item.target_currency);

      if (code && !ratesMap.has(code) && Number(item.rate)) {
        ratesMap.set(code, Number(item.rate));
      }
    });

    const fromRate = await resolveRateAgainstBase(
      fromCurrency,
      baseCurrency,
      ratesMap,
    );
    const toRate = await resolveRateAgainstBase(
      toCurrency,
      baseCurrency,
      ratesMap,
    );

    if (!fromRate || !toRate) {
      return res.status(404).json({
        ok: false,
        message: "Exchange rate pair is not available.",
      });
    }

    const rate = toRate / fromRate;
    const convertedAmount = amount * rate;

    const newestRate = rates[0] || null;

    return res.status(200).json({
      ok: true,
      data: {
        fromCurrency,
        toCurrency,
        amount: roundAmount(amount),
        convertedAmount: roundAmount(convertedAmount),
        rate: roundAmount(rate),
        baseCurrency,
        updatedAt: newestRate?.updatedAt || null,
      },
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

const getCurrencies = async (req, res) => {
  try {
    const rates = await ExchangeRate.findAll({
      order: [
        ["target_currency", "ASC"],
        ["base_currency", "ASC"],
      ],
    });

    if (!rates.length) {
      return res.status(200).json({
        ok: true,
        data: FALLBACK_ALL_CODES.map(mapFallbackCurrency),
      });
    }

    const data = sortCurrencies(
      dedupeByCurrencyCode(rates.map(mapRateToCurrency)),
    );

    return res.status(200).json({
      ok: true,
      data,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

const getPopularCurrencies = async (req, res) => {
  try {
    const rates = await ExchangeRate.findAll({
      where: { is_popular: true },
      order: [
        ["base_currency", "ASC"],
        ["target_currency", "ASC"],
      ],
    });

    if (!rates.length) {
      return res.status(200).json({
        ok: true,
        data: FALLBACK_POPULAR_CODES.map((code) => ({
          ...mapFallbackCurrency(code),
          isPopular: true,
        })),
      });
    }

    const data = dedupeByCurrencyCode(rates.map(mapRateToCurrency)).filter(
      (item) => item.isPopular,
    );

    return res.status(200).json({
      ok: true,
      data,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  convertCurrency,
  getCurrencies,
  getPopularCurrencies,
};
