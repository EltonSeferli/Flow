import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import SyncAltRoundedIcon from "@mui/icons-material/SyncAltRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import { useEffect, useMemo, useRef, useState } from "react";
import Header from "../../components/layouts/header/Header";
import ErrorBanner from "../../components/ui/errorBanner/ErrorBanner";
import { financexApi } from "../../api/financexApi";
import { useTranslate } from "../../context/TranslateContext";
import { formatCurrency } from "../../utils/format";
import styles from "./ExchangePage.module.css";

const FALLBACK_CURRENCY_OPTIONS = [
  { code: "USD", name: "US Dollar", countryCode: "US", isPopular: true },
  {
    code: "AZN",
    name: "Azerbaijani Manat",
    countryCode: "AZ",
    isPopular: true,
  },
  { code: "EUR", name: "Euro", countryCode: "EU", isPopular: true },
  { code: "GBP", name: "British Pound", countryCode: "GB", isPopular: true },
  { code: "TRY", name: "Turkish Lira", countryCode: "TR", isPopular: true },
  { code: "JPY", name: "Japanese Yen", countryCode: "JP", isPopular: true },
];

const flagFromCountryCode = (countryCode) => {
  const normalizedCode = String(countryCode || "")
    .toUpperCase()
    .trim();

  if (!/^[A-Z]{2}$/.test(normalizedCode)) {
    return "🏳️";
  }

  return Array.from(normalizedCode)
    .map((char) => String.fromCodePoint(char.charCodeAt(0) + 127397))
    .join("");
};

const mapCurrencyItem = (item) => {
  const code = String(item?.code || "").toUpperCase();
  const countryCode = String(item?.countryCode || "").toUpperCase();
  const name =
    typeof item?.countryName === "string" && item.countryName.trim()
      ? item.countryName.trim()
      : Array.isArray(item?.countryNames) &&
          typeof item.countryNames[0] === "string" &&
          item.countryNames[0].trim()
        ? item.countryNames[0].trim()
        : code;

  return {
    code,
    name,
    isPopular: Boolean(item?.isPopular),
    countryCode,
    flagEmoji:
      String(item?.flagEmoji || "") || flagFromCountryCode(countryCode),
    baseCurrency: String(item?.baseCurrency || "USD").toUpperCase(),
    rate: item?.rate == null ? null : Number(item.rate),
  };
};

function ExchangePage() {
  const { t } = useTranslate();
  const [currencies, setCurrencies] = useState([]);
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("AZN");
  const [amount, setAmount] = useState("1000");
  const [convertedAmount, setConvertedAmount] = useState(0);
  const [conversionRate, setConversionRate] = useState(0);
  const [benchmarks, setBenchmarks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isConverting, setIsConverting] = useState(false);
  const [error, setError] = useState("");
  const [isFromCurrencyOpen, setIsFromCurrencyOpen] = useState(false);
  const [isToCurrencyOpen, setIsToCurrencyOpen] = useState(false);
  const [fromCurrencySearch, setFromCurrencySearch] = useState("");
  const [toCurrencySearch, setToCurrencySearch] = useState("");
  const fromCurrencyRef = useRef(null);
  const toCurrencyRef = useRef(null);

  const currencyOptions = useMemo(() => {
    if (currencies.length > 0) {
      return currencies;
    }

    return FALLBACK_CURRENCY_OPTIONS.map((item) => ({
      ...item,
      flagEmoji: flagFromCountryCode(item.countryCode),
      baseCurrency: "USD",
      rate: null,
    }));
  }, [currencies]);

  const selectedFrom = currencyOptions.find(
    (item) => item.code === fromCurrency,
  ) ||
    currencyOptions[0] || {
      code: "USD",
      name: "US Dollar",
      flagEmoji: "🇺🇸",
    };

  const selectedTo = currencyOptions.find((item) => item.code === toCurrency) ||
    currencyOptions[1] || {
      code: "AZN",
      name: "Azerbaijani Manat",
      flagEmoji: "🇦🇿",
    };

  const filterCurrencies = (searchValue, isPopular) => {
    const normalized = String(searchValue || "")
      .trim()
      .toLowerCase();

    return currencyOptions.filter((option) => {
      if (Boolean(option.isPopular) !== isPopular) {
        return false;
      }

      if (!normalized) {
        return true;
      }

      const text = `${option.code} ${option.name}`.toLowerCase();
      return text.includes(normalized);
    });
  };

  const fromPopularOptions = filterCurrencies(fromCurrencySearch, true);
  const fromAllOptions = filterCurrencies(fromCurrencySearch, false);
  const toPopularOptions = filterCurrencies(toCurrencySearch, true);
  const toAllOptions = filterCurrencies(toCurrencySearch, false);

  const hasFromResults =
    fromPopularOptions.length > 0 || fromAllOptions.length > 0;
  const hasToResults = toPopularOptions.length > 0 || toAllOptions.length > 0;

  const loadExchangeData = async () => {
    try {
      setError("");
      setIsLoading(true);

      const [currenciesData, popularData] = await Promise.all([
        financexApi.getCurrencies(),
        financexApi.getPopularCurrencies(),
      ]);

      const normalizedCurrencies = Array.isArray(currenciesData)
        ? currenciesData.map(mapCurrencyItem).filter((item) => item.code)
        : [];

      const normalizedBenchmarks = Array.isArray(popularData)
        ? popularData
            .map(mapCurrencyItem)
            .filter((item) => item.code)
            .slice(0, 4)
        : [];

      setCurrencies(normalizedCurrencies);
      setBenchmarks(normalizedBenchmarks);

      if (normalizedCurrencies.length > 1) {
        const defaultFrom = normalizedCurrencies.find(
          (item) => item.code === "USD",
        );
        const defaultTo = normalizedCurrencies.find(
          (item) => item.code === "AZN",
        );

        setFromCurrency(defaultFrom?.code || normalizedCurrencies[0].code);
        setToCurrency(defaultTo?.code || normalizedCurrencies[1].code);
      }
    } catch (loadError) {
      setError(
        loadError.message ||
          t("exchange.loadFailed", "Exchange data failed to load."),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const convertNow = async () => {
    const parsedAmount = Number(amount);

    if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
      setError(
        t(
          "exchange.amountMustBeNonNegative",
          "Amount must be a non-negative number.",
        ),
      );
      return;
    }

    try {
      setError("");
      setIsConverting(true);

      const result = await financexApi.convertCurrency({
        fromCurrency,
        toCurrency,
        amount: parsedAmount,
      });

      setConvertedAmount(Number(result?.convertedAmount || 0));
      setConversionRate(Number(result?.rate || 0));
    } catch (convertError) {
      setError(
        convertError.message ||
          t("exchange.convertFailed", "Failed to convert currency."),
      );
      setConvertedAmount(0);
      setConversionRate(0);
    } finally {
      setIsConverting(false);
    }
  };

  useEffect(() => {
    void loadExchangeData();
  }, []);

  useEffect(() => {
    if (isLoading) {
      return;
    }

    const timer = setTimeout(() => {
      void convertNow();
    }, 180);

    return () => clearTimeout(timer);
  }, [fromCurrency, toCurrency, amount, isLoading]);

  useEffect(() => {
    if (!isFromCurrencyOpen && !isToCurrencyOpen) {
      return undefined;
    }

    const handleOutsideClick = (event) => {
      if (
        fromCurrencyRef.current &&
        !fromCurrencyRef.current.contains(event.target)
      ) {
        setIsFromCurrencyOpen(false);
      }

      if (
        toCurrencyRef.current &&
        !toCurrencyRef.current.contains(event.target)
      ) {
        setIsToCurrencyOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsFromCurrencyOpen(false);
        setIsToCurrencyOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isFromCurrencyOpen, isToCurrencyOpen]);

  const onSwapCurrencies = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  const chooseFromCurrency = (code) => {
    setFromCurrency(code);
    setIsFromCurrencyOpen(false);
    setFromCurrencySearch("");
  };

  const chooseToCurrency = (code) => {
    setToCurrency(code);
    setIsToCurrencyOpen(false);
    setToCurrencySearch("");
  };

  const benchmarkCards = useMemo(() => {
    return benchmarks.map((item) => ({
      id: `${item.baseCurrency}-${item.code}`,
      pair: `${item.baseCurrency}/${item.code}`,
      value: item.rate == null ? "-" : Number(item.rate).toFixed(4),
      trend: "0.00%",
      flag: item.flagEmoji || flagFromCountryCode(item.countryCode),
    }));
  }, [benchmarks]);

  return (
    <section className={styles.page}>
      <Header />

      <div className={styles.headerBlock}>
        <h1>{t("exchange.pageTitle", "Currency Exchange")}</h1>
        <p className={styles.headerDescription}>
          {t(
            "exchange.pageDescription",
            "Convert amounts instantly with up-to-date market rates.",
          )}
        </p>
      </div>

      <ErrorBanner message={error} />

      <article className={styles.exchangeCard}>
        <div className={styles.exchangeTop}>
          <div className={styles.currencyColumn}>
            <p className={styles.fieldLabel}>
              {t("exchange.convertFrom", "Convert from")}
            </p>
            <div className={styles.currencySelectWrap} ref={fromCurrencyRef}>
              <button
                type="button"
                className={styles.currencyTrigger}
                aria-haspopup="listbox"
                aria-expanded={isFromCurrencyOpen}
                onClick={() => {
                  setIsFromCurrencyOpen((prev) => !prev);
                  setIsToCurrencyOpen(false);
                }}
              >
                <span className={styles.currencyValue}>
                  <span className={styles.inlineFlag}>
                    {selectedFrom.flagEmoji || "🏳️"}
                  </span>
                  <span className={styles.currencyText}>
                    <strong>{selectedFrom.code}</strong> - {selectedFrom.name}
                  </span>
                </span>
                <KeyboardArrowDownRoundedIcon sx={{ fontSize: 20 }} />
              </button>

              {isFromCurrencyOpen ? (
                <div className={styles.currencyDropdown} role="listbox">
                  <div className={styles.currencySearchWrap}>
                    <SearchRoundedIcon sx={{ fontSize: 18 }} />
                    <input
                      className={styles.currencySearchInput}
                      type="text"
                      placeholder={t(
                        "exchange.searchCurrencies",
                        "Search currencies...",
                      )}
                      value={fromCurrencySearch}
                      onChange={(event) =>
                        setFromCurrencySearch(event.target.value)
                      }
                      autoFocus
                    />
                  </div>
                  {!hasFromResults ? (
                    <p className={styles.currencyEmpty}>
                      {t("exchange.noCurrenciesFound", "No currencies found")}
                    </p>
                  ) : (
                    <div className={styles.currencyList}>
                      {fromPopularOptions.length > 0 ? (
                        <>
                          <p className={styles.currencyGroupTitle}>
                            {t("exchange.popularCurrencies", "Popular")}
                          </p>
                          {fromPopularOptions.map((option) => (
                            <button
                              key={`from-popular-${option.code}`}
                              type="button"
                              className={styles.currencyOption}
                              onClick={() => chooseFromCurrency(option.code)}
                            >
                              <span className={styles.currencyOptionLeft}>
                                <span className={styles.inlineFlag}>
                                  {option.flagEmoji || "🏳️"}
                                </span>
                                <span>
                                  <strong>{option.code}</strong> - {option.name}
                                </span>
                              </span>
                              {option.code === fromCurrency ? (
                                <CheckRoundedIcon sx={{ fontSize: 18 }} />
                              ) : null}
                            </button>
                          ))}
                        </>
                      ) : null}

                      {fromAllOptions.length > 0 ? (
                        <>
                          <p className={styles.currencyGroupTitle}>
                            {t("exchange.allCurrencies", "All currencies")}
                          </p>
                          {fromAllOptions.map((option) => (
                            <button
                              key={`from-all-${option.code}`}
                              type="button"
                              className={styles.currencyOption}
                              onClick={() => chooseFromCurrency(option.code)}
                            >
                              <span className={styles.currencyOptionLeft}>
                                <span className={styles.inlineFlag}>
                                  {option.flagEmoji || "🏳️"}
                                </span>
                                <span>
                                  <strong>{option.code}</strong> - {option.name}
                                </span>
                              </span>
                              {option.code === fromCurrency ? (
                                <CheckRoundedIcon sx={{ fontSize: 18 }} />
                              ) : null}
                            </button>
                          ))}
                        </>
                      ) : null}
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            <p className={styles.fieldLabel}>
              {t("exchange.amount", "Amount")}
            </p>
            <input
              className={styles.amountInput}
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </div>

          <button
            type="button"
            className={styles.swapButton}
            onClick={onSwapCurrencies}
            aria-label={t("exchange.swapCurrencies", "Swap currencies")}
          >
            <SwapHorizRoundedIcon sx={{ fontSize: 18 }} />
          </button>

          <div className={styles.currencyColumn}>
            <p className={styles.fieldLabel}>
              {t("exchange.convertTo", "Convert to")}
            </p>
            <div className={styles.currencySelectWrap} ref={toCurrencyRef}>
              <button
                type="button"
                className={styles.currencyTrigger}
                aria-haspopup="listbox"
                aria-expanded={isToCurrencyOpen}
                onClick={() => {
                  setIsToCurrencyOpen((prev) => !prev);
                  setIsFromCurrencyOpen(false);
                }}
              >
                <span className={styles.currencyValue}>
                  <span className={styles.inlineFlag}>
                    {selectedTo.flagEmoji || "🏳️"}
                  </span>
                  <span className={styles.currencyText}>
                    <strong>{selectedTo.code}</strong> - {selectedTo.name}
                  </span>
                </span>
                <KeyboardArrowDownRoundedIcon sx={{ fontSize: 20 }} />
              </button>

              {isToCurrencyOpen ? (
                <div className={styles.currencyDropdown} role="listbox">
                  <div className={styles.currencySearchWrap}>
                    <SearchRoundedIcon sx={{ fontSize: 18 }} />
                    <input
                      className={styles.currencySearchInput}
                      type="text"
                      placeholder={t(
                        "exchange.searchCurrencies",
                        "Search currencies...",
                      )}
                      value={toCurrencySearch}
                      onChange={(event) =>
                        setToCurrencySearch(event.target.value)
                      }
                      autoFocus
                    />
                  </div>
                  {!hasToResults ? (
                    <p className={styles.currencyEmpty}>
                      {t("exchange.noCurrenciesFound", "No currencies found")}
                    </p>
                  ) : (
                    <div className={styles.currencyList}>
                      {toPopularOptions.length > 0 ? (
                        <>
                          <p className={styles.currencyGroupTitle}>
                            {t("exchange.popularCurrencies", "Popular")}
                          </p>
                          {toPopularOptions.map((option) => (
                            <button
                              key={`to-popular-${option.code}`}
                              type="button"
                              className={styles.currencyOption}
                              onClick={() => chooseToCurrency(option.code)}
                            >
                              <span className={styles.currencyOptionLeft}>
                                <span className={styles.inlineFlag}>
                                  {option.flagEmoji || "🏳️"}
                                </span>
                                <span>
                                  <strong>{option.code}</strong> - {option.name}
                                </span>
                              </span>
                              {option.code === toCurrency ? (
                                <CheckRoundedIcon sx={{ fontSize: 18 }} />
                              ) : null}
                            </button>
                          ))}
                        </>
                      ) : null}

                      {toAllOptions.length > 0 ? (
                        <>
                          <p className={styles.currencyGroupTitle}>
                            {t("exchange.allCurrencies", "All currencies")}
                          </p>
                          {toAllOptions.map((option) => (
                            <button
                              key={`to-all-${option.code}`}
                              type="button"
                              className={styles.currencyOption}
                              onClick={() => chooseToCurrency(option.code)}
                            >
                              <span className={styles.currencyOptionLeft}>
                                <span className={styles.inlineFlag}>
                                  {option.flagEmoji || "🏳️"}
                                </span>
                                <span>
                                  <strong>{option.code}</strong> - {option.name}
                                </span>
                              </span>
                              {option.code === toCurrency ? (
                                <CheckRoundedIcon sx={{ fontSize: 18 }} />
                              ) : null}
                            </button>
                          ))}
                        </>
                      ) : null}
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            <p className={styles.fieldLabel}>
              {t("exchange.youReceive", "You receive")}
            </p>
            <p className={styles.receivedValue}>
              {formatCurrency(convertedAmount, toCurrency)}
            </p>
          </div>
        </div>

        <div className={styles.centerActions}>
          <p className={styles.rateNote}>
            <SyncAltRoundedIcon sx={{ fontSize: 14 }} />
            {t("exchange.rateLine", "Exchange Rate: 1 {from} = {rate} {to}", {
              from: fromCurrency,
              rate: Number(conversionRate || 0).toFixed(4),
              to: toCurrency,
            })}
          </p>
        </div>
      </article>

      <section className={styles.benchmarkSection}>
        <div className={styles.benchmarkHead}>
          <p>{t("exchange.globalBenchmarks", "Global Benchmarks")}</p>
          <span>
            {isLoading
              ? t("exchange.updating", "Updating...")
              : t("exchange.updatedNow", "Updated now")}
          </span>
        </div>

        <div className={styles.benchmarkGrid}>
          {(benchmarkCards.length > 0 ? benchmarkCards : []).map((card) => (
            <article key={card.id} className={styles.benchmarkCard}>
              <div className={styles.benchmarkLeft}>
                <span className={styles.benchmarkFlag}>
                  {card.flag || "🏳️"}
                </span>
                <strong>{card.pair}</strong>
              </div>
              <div className={styles.benchmarkRight}>
                <strong>{card.value}</strong>
                <span>{card.trend}</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}

export default ExchangePage;
