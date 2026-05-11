import { useEffect, useRef, useState } from "react";
import { adminApi } from "../../api/adminApi";
import { useTranslate } from "../../context/TranslateContext";
import styles from "./CurrencyControl.module.css";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import RemoveCircleOutlineRoundedIcon from "@mui/icons-material/RemoveCircleOutlineRounded";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import ToggleOnRoundedIcon from "@mui/icons-material/ToggleOnRounded";
import ToggleOffRoundedIcon from "@mui/icons-material/ToggleOffRounded";
import CachedRoundedIcon from "@mui/icons-material/CachedRounded";
import Button from "../../components/ui/button/Button";

const flagFromCountryCode = (countryCode) => {
  const normalizedCode = String(countryCode || "")
    .toUpperCase()
    .trim();
  if (!/^[A-Z]{2}$/.test(normalizedCode)) return "🏳️";
  return Array.from(normalizedCode)
    .map((c) => String.fromCodePoint(c.charCodeAt(0) + 127397))
    .join("");
};

export default function CurrencyControl() {
  const { t } = useTranslate();
  const [currencies, setCurrencies] = useState([]);
  const [popular, setPopular] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchingFromApi, setFetchingFromApi] = useState(false);
  const [savingCode, setSavingCode] = useState(null);
  const [searchLeft, setSearchLeft] = useState("");
  const [searchRight, setSearchRight] = useState("");
  const [isPopularOpen, setIsPopularOpen] = useState(false);
  const popularDropdownRef = useRef(null);

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    if (!isPopularOpen) {
      return undefined;
    }

    const handleOutsideClick = (event) => {
      if (!popularDropdownRef.current?.contains(event.target)) {
        setIsPopularOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsPopularOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isPopularOpen]);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getCurrencies();
      const pop = await adminApi.getPopularCurrencies();

      const list = Array.isArray(res?.data || res)
        ? (res.data || res).map((item) => ({
            code: item.code || item.targetCurrency || item.code,
            baseCurrency: item.baseCurrency || item.base_currency || "USD",
            name:
              item.countryName ||
              (item.countryNames && item.countryNames[0]) ||
              item.name ||
              item.code,
            flagEmoji: item.flagEmoji || flagFromCountryCode(item.countryCode),
            rate: item.rate == null ? "" : String(item.rate),
            isPopular: Boolean(item.isPopular),
          }))
        : [];

      setCurrencies(list);
      setPopular(Array.isArray(pop?.data || pop) ? pop.data || pop : []);
    } catch (err) {
      console.error("Failed to load currencies", err.message || err);
    } finally {
      setLoading(false);
    }
  };

  const togglePopular = async (code) => {
    setSavingCode(code);
    try {
      const item = currencies.find((c) => c.code === code);
      await adminApi.updateCurrency(code, { is_popular: !item.isPopular });
      await loadData();
    } catch (err) {
      console.error(err);
    } finally {
      setSavingCode(null);
    }
  };

  const saveRate = async (code) => {
    setSavingCode(code);
    try {
      const item = currencies.find((c) => c.code === code);
      const rate = item.rate === "" ? null : Number(item.rate);
      await adminApi.updateCurrency(code, { rate });
      await loadData();
    } catch (err) {
      console.error(err);
    } finally {
      setSavingCode(null);
    }
  };

  const handleFetchFromApi = async () => {
    try {
      setFetchingFromApi(true);
      await adminApi.fetchCurrenciesFromApi();
      await loadData();
    } catch (err) {
      console.error("Failed to fetch currencies from API", err.message || err);
    } finally {
      setFetchingFromApi(false);
    }
  };

  const updateLocalRate = (code, value) => {
    setCurrencies((prev) =>
      prev.map((c) => (c.code === code ? { ...c, rate: value } : c)),
    );
  };

  const filteredCurrencies = currencies.filter((c) =>
    `${c.code} ${c.name}`.toLowerCase().includes(searchLeft.toLowerCase()),
  );

  const filteredPopular = popular.filter((p) =>
    `${p.code} ${p.countryName || p.name}`
      .toLowerCase()
      .includes(searchRight.toLowerCase()),
  );

  const filteredNonPopular = currencies
    .filter((c) => !c.isPopular)
    .filter((c) =>
      `${c.code} ${c.name}`.toLowerCase().includes(searchRight.toLowerCase()),
    );

  return (
    <div className={styles.page}>
      <header className={styles.heroRow}>
        <div className={styles.heroText}>
          <h1>{t("admin.currencyControl.title", "Market Overview")}</h1>
          <p className={styles.subtitle}>
            {t(
              "admin.currencyControl.subtitle",
              "Yerli bazar nizamlanmasi ve populyar valyutalar",
            )}
          </p>
        </div>
        <Button onClick={handleFetchFromApi} disabled={fetchingFromApi}>
          <CachedRoundedIcon />
          {fetchingFromApi
            ? t("admin.currencyControl.fetchingFromApi", "Fetching...")
            : t("admin.currencyControl.fetchFromApi", "Fetch from API")}
        </Button>
      </header>

      <div className={styles.content}>
        <div className={styles.left}>
          <div className={styles.tableHead}>
            <div>{t("admin.currencyControl.pair", "Currency")}</div>
            <div>{t("admin.currencyControl.rate", "Rate")}</div>
            <div>{t("admin.currencyControl.actions", "Actions")}</div>
          </div>
          <input
            type="text"
            placeholder={t(
              "admin.currencyControl.searchCurrencies",
              "Search currencies...",
            )}
            value={searchLeft}
            onChange={(e) => setSearchLeft(e.target.value)}
            className={styles.searchInput}
          />
          {loading ? (
            <div className={styles.loading}>
              {t("common.loading", "Loading...")}
            </div>
          ) : (
            <div className={styles.table}>
              {filteredCurrencies.map((c) => (
                <div key={c.code} className={styles.row}>
                  <div className={styles.colLeft}>
                    <span className={styles.flag}>{c.flagEmoji}</span>
                    <div>
                      <div
                        className={styles.code}
                      >{`${c.code} / ${c.baseCurrency}`}</div>
                      <div className={styles.name}>{c.name}</div>
                    </div>
                  </div>
                  <div className={styles.colRate}>
                    <input
                      value={c.rate}
                      onChange={(e) => updateLocalRate(c.code, e.target.value)}
                      className={styles.rateInput}
                    />
                  </div>
                  <div className={styles.colActions}>
                    <Button
                      className={styles.saveBtn}
                      onClick={() => saveRate(c.code)}
                      disabled={savingCode === c.code}
                      variant="ghost"
                    >
                      {savingCode === c.code ? (
                        "..."
                      ) : (
                        <CheckCircleOutlineRoundedIcon fontSize="small" />
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <aside className={styles.right}>
          <h3>
            {t("admin.currencyControl.popularManagement", "Popular Management")}
          </h3>

          <div className={styles.popularDropdown} ref={popularDropdownRef}>
            <Button
              type="button"
              className={styles.popularTrigger}
              aria-haspopup="listbox"
              aria-expanded={isPopularOpen}
              onClick={() => setIsPopularOpen((prev) => !prev)}
            >
              <SearchRoundedIcon sx={{ fontSize: 20 }} />
              <span>
                {t(
                  "admin.currencyControl.searchCurrencies",
                  "Search currencies...",
                )}
              </span>
              <KeyboardArrowDownRoundedIcon sx={{ fontSize: 20 }} />
            </Button>

            {isPopularOpen ? (
              <div className={styles.popularDropdownPanel} role="listbox">
                <div className={styles.popularSearchWrap}>
                  <SearchRoundedIcon sx={{ fontSize: 20 }} />
                  <input
                    type="text"
                    className={styles.popularSearchInput}
                    placeholder={t(
                      "admin.currencyControl.searchCurrencies",
                      "Search currencies...",
                    )}
                    value={searchRight}
                    onChange={(e) => setSearchRight(e.target.value)}
                    autoFocus
                  />
                </div>

                <div className={styles.popularList}>
                  {filteredPopular.length > 0 ? (
                    <>
                      <p className={styles.popularGroupTitle}>
                        {t("admin.currencyControl.popular", "POPULAR")}
                      </p>
                      {filteredPopular.map((p) => (
                        <div key={p.code} className={styles.popularModalRow}>
                          <div className={styles.popularModalLeft}>
                            <span className={styles.flag}>
                              {p.flagEmoji ||
                                flagFromCountryCode(p.countryCode)}
                            </span>
                            <div>
                              <div className={styles.code}>{p.code}</div>
                              <div className={styles.name}>
                                {p.countryName || p.name}
                              </div>
                            </div>
                          </div>
                          <Button
                            onClick={() => togglePopular(p.code)}
                            disabled={savingCode === p.code}
                            className={`${styles.toggleBtn} ${styles.menuToggleBtn}`}
                            variant="ghost"
                            size="sm"
                          >
                            <ToggleOnRoundedIcon />
                          </Button>
                        </div>
                      ))}
                    </>
                  ) : null}

                  {filteredNonPopular.length > 0 ? (
                    <>
                      <p className={styles.popularGroupTitle}>
                        {t(
                          "admin.currencyControl.allCurrencies",
                          "ALL CURRENCIES",
                        )}
                      </p>
                      {filteredNonPopular.map((c) => (
                        <div key={c.code} className={styles.popularModalRow}>
                          <div className={styles.popularModalLeft}>
                            <span className={styles.flag}>{c.flagEmoji}</span>
                            <div>
                              <div className={styles.code}>{c.code}</div>
                              <div className={styles.name}>{c.name}</div>
                            </div>
                          </div>
                          <Button
                            onClick={() => togglePopular(c.code)}
                            disabled={savingCode === c.code}
                            className={`${styles.toggleBtn} ${styles.menuToggleBtn}`}
                            variant="ghost"
                            size="sm"
                          >
                            <ToggleOffRoundedIcon />
                          </Button>
                        </div>
                      ))}
                    </>
                  ) : null}

                  {filteredPopular.length === 0 &&
                    filteredNonPopular.length === 0 && (
                      <p className={styles.popularEmpty}>
                        {t(
                          "admin.currencyControl.noCurrenciesFound",
                          "No currencies found",
                        )}
                      </p>
                    )}
                </div>
              </div>
            ) : (
              // Show popular list when dropdown closed
              <div className={styles.popularListDefault}>
                {popular.length > 0 ? (
                  popular.map((p) => (
                    <div key={p.code} className={styles.popularModalRow}>
                      <div className={styles.popularModalLeft}>
                        <span className={styles.flag}>
                          {p.flagEmoji || flagFromCountryCode(p.countryCode)}
                        </span>
                        <div>
                          <div className={styles.code}>{p.code}</div>
                          <div className={styles.name}>
                            {p.countryName || p.name}
                          </div>
                        </div>
                      </div>
                      <Button
                        onClick={() => togglePopular(p.code)}
                        disabled={savingCode === p.code}
                        className={`${styles.toggleBtn} ${styles.removeBtn}`}
                        variant="ghost"
                        size="sm"
                      >
                        <RemoveCircleOutlineRoundedIcon />
                      </Button>
                    </div>
                  ))
                ) : (
                  <p className={styles.popularEmpty}>
                    {t(
                      "admin.currencyControl.noPopular",
                      "No popular currencies",
                    )}
                  </p>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
