const https = require("https");
const { Op } = require("sequelize");
const { ExchangeRate } = require("../models");

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const SCHEDULE_HOUR = 0;
const SCHEDULE_MINUTE = 1;

const POPULAR_CURRENCIES = new Set([
  "USD",
  "AZN",
  "EUR",
  "GBP",
  "TRY",
  "RUB",
  "AED",
  "SAR",
  "CNY",
  "JPY",
]);

let dailySyncTimer = null;
let dailySyncInterval = null;
let syncInProgress = false;

const getApiKey = () => {
  return (
    process.env.EXCHANCE_RATE_API_KEY ||
    process.env.EXCHANGE_RATE_API_KEY ||
    ""
  ).trim();
};

const getBaseCurrency = () => {
  return (process.env.EXCHANGE_RATE_BASE || "USD").trim().toUpperCase();
};

const fetchJson = (url) => {
  return new Promise((resolve, reject) => {
    const request = https.get(url, (response) => {
      let raw = "";

      response.on("data", (chunk) => {
        raw += chunk;
      });

      response.on("end", () => {
        if (response.statusCode < 200 || response.statusCode >= 300) {
          reject(
            new Error(
              `Exchange API request failed with status ${response.statusCode}`,
            ),
          );
          return;
        }

        try {
          resolve(JSON.parse(raw));
        } catch {
          reject(new Error("Failed to parse exchange API response"));
        }
      });
    });

    request.on("error", (error) => {
      reject(error);
    });

    request.setTimeout(15000, () => {
      request.destroy(new Error("Exchange API request timed out"));
    });
  });
};

const buildRatesUrl = (apiKey, baseCurrency) => {
  return `https://v6.exchangerate-api.com/v6/${apiKey}/latest/${baseCurrency}`;
};

const syncExchangeRates = async () => {
  if (syncInProgress) {
    return { skipped: true, reason: "sync_in_progress" };
  }

  const apiKey = getApiKey();
  if (!apiKey) {
    return { skipped: true, reason: "missing_api_key" };
  }

  syncInProgress = true;

  try {
    const baseCurrency = getBaseCurrency();
    const response = await fetchJson(buildRatesUrl(apiKey, baseCurrency));

    if (response?.result !== "success") {
      throw new Error(
        response?.["error-type"] || "Exchange API returned error",
      );
    }

    const conversionRates = response?.conversion_rates || {};
    const targets = Object.keys(conversionRates);

    if (targets.length === 0) {
      throw new Error("Exchange API returned empty conversion rates");
    }

    const rows = targets.map((targetCurrency) => ({
      base_currency: baseCurrency,
      target_currency: String(targetCurrency).toUpperCase(),
      rate: Number(conversionRates[targetCurrency] || 0),
      time_last_update_unix: response.time_last_update_unix || null,
      time_last_update_utc: response.time_last_update_utc || null,
      is_popular: POPULAR_CURRENCIES.has(String(targetCurrency).toUpperCase()),
    }));

    await ExchangeRate.bulkCreate(rows, {
      updateOnDuplicate: [
        "rate",
        "time_last_update_unix",
        "time_last_update_utc",
        "is_popular",
      ],
    });

    await ExchangeRate.destroy({
      where: {
        base_currency: baseCurrency,
        target_currency: {
          [Op.notIn]: targets.map((currency) => String(currency).toUpperCase()),
        },
      },
    });

    return {
      skipped: false,
      baseCurrency,
      totalRates: rows.length,
      updatedAt: response.time_last_update_utc || null,
    };
  } finally {
    syncInProgress = false;
  }
};

const getDelayUntilNextRun = () => {
  const now = new Date();
  const next = new Date(now);

  next.setHours(SCHEDULE_HOUR, SCHEDULE_MINUTE, 0, 0);

  if (next <= now) {
    next.setDate(next.getDate() + 1);
  }

  return next.getTime() - now.getTime();
};

const startExchangeRatesScheduler = async () => {
  const apiKey = getApiKey();
  if (!apiKey) {
    console.warn("⚠ Exchange rate sync skipped: API key is not configured.");
    return;
  }

  try {
    const initial = await syncExchangeRates();
    if (!initial.skipped) {
      console.log(
        `✓ Exchange rates synced (${initial.totalRates} rates, base: ${initial.baseCurrency})`,
      );
    }
  } catch (error) {
    console.error("Exchange rate initial sync failed:", error.message);
  }

  if (dailySyncTimer || dailySyncInterval) {
    return;
  }

  const initialDelay = getDelayUntilNextRun();

  dailySyncTimer = setTimeout(async () => {
    const runScheduledSync = async () => {
      try {
        const result = await syncExchangeRates();
        if (!result.skipped) {
          console.log(
            `✓ Exchange rates refreshed at 00:01 (${result.totalRates} rates)`,
          );
        }
      } catch (error) {
        console.error("Exchange rate scheduled sync failed:", error.message);
      }
    };

    await runScheduledSync();
    dailySyncInterval = setInterval(runScheduledSync, ONE_DAY_MS);
  }, initialDelay);

  console.log("✓ Exchange rate scheduler enabled (daily at 00:01)");
};

module.exports = {
  syncExchangeRates,
  startExchangeRatesScheduler,
};
