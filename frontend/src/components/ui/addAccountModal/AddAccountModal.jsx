import { useEffect, useMemo, useRef, useState } from "react";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import Button from "../button/Button";
import ErrorBanner from "../errorBanner/ErrorBanner";
import Input from "../input/Input";
import Select from "../select/Select";
import { financexApi } from "../../../api/financexApi";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./AddAccountModal.module.css";

const initialForm = {
  name: "",
  type: "BANK",
  balance: "0",
  currency: "AZN",
  description: "",
};

const COMMON_CURRENCY_OPTIONS = [
  { value: "AZN", name: "Azerbaijani Manat", countryCode: "AZ" },
  { value: "USD", name: "US Dollar", countryCode: "US" },
  { value: "EUR", name: "Euro", countryCode: "EU" },
  { value: "GBP", name: "British Pound", countryCode: "GB" },
  { value: "TRY", name: "Turkish Lira", countryCode: "TR" },
  { value: "RUB", name: "Russian Ruble", countryCode: "RU" },
  { value: "AED", name: "UAE Dirham", countryCode: "AE" },
  { value: "SAR", name: "Saudi Riyal", countryCode: "SA" },
  { value: "CNY", name: "Chinese Yuan", countryCode: "CN" },
  { value: "JPY", name: "Japanese Yen", countryCode: "JP" },
  { value: "CAD", name: "Canadian Dollar", countryCode: "CA" },
  { value: "AUD", name: "Australian Dollar", countryCode: "AU" },
  { value: "CHF", name: "Swiss Franc", countryCode: "CH" },
  { value: "SEK", name: "Swedish Krona", countryCode: "SE" },
  { value: "NOK", name: "Norwegian Krone", countryCode: "NO" },
  { value: "DKK", name: "Danish Krone", countryCode: "DK" },
  { value: "PLN", name: "Polish Zloty", countryCode: "PL" },
  { value: "KZT", name: "Kazakhstani Tenge", countryCode: "KZ" },
  { value: "UAH", name: "Ukrainian Hryvnia", countryCode: "UA" },
  { value: "GEL", name: "Georgian Lari", countryCode: "GE" },
  { value: "INR", name: "Indian Rupee", countryCode: "IN" },
  { value: "PKR", name: "Pakistani Rupee", countryCode: "PK" },
  { value: "KRW", name: "South Korean Won", countryCode: "KR" },
  { value: "SGD", name: "Singapore Dollar", countryCode: "SG" },
  { value: "MYR", name: "Malaysian Ringgit", countryCode: "MY" },
  { value: "THB", name: "Thai Baht", countryCode: "TH" },
  { value: "BRL", name: "Brazilian Real", countryCode: "BR" },
  { value: "ZAR", name: "South African Rand", countryCode: "ZA" },
  { value: "BTC", name: "Bitcoin", countryCode: "" },
  { value: "ETH", name: "Ethereum", countryCode: "" },
  { value: "ADA", name: "Cardano", countryCode: "" },
];

const countryCodeToFlagEmoji = (countryCode) => {
  const normalizedCode = String(countryCode || "")
    .toUpperCase()
    .trim();

  if (!/^[A-Z]{2}$/.test(normalizedCode)) {
    return "";
  }

  return Array.from(normalizedCode)
    .map((char) => String.fromCodePoint(char.charCodeAt(0) + 127397))
    .join("");
};

const parseCurrencyOption = (option) => {
  const code = String(option?.value || "").toUpperCase();

  if (!code) {
    return null;
  }

  const label = String(option?.label || "").trim();
  const separatorIndex = label.indexOf("-");
  const nameFromLabel =
    separatorIndex >= 0 ? label.slice(separatorIndex + 1).trim() : "";

  return {
    value: code,
    name: nameFromLabel || label || code,
    isPopular: Boolean(option?.isPopular),
    countryCode: String(option?.countryCode || "").toUpperCase(),
    flagEmoji:
      String(option?.flagEmoji || "") ||
      countryCodeToFlagEmoji(String(option?.countryCode || "")),
  };
};

const getCurrencyFlagEmoji = (option) => {
  if (!option) {
    return "🏳️";
  }

  const emojiFromPayload = String(option.flagEmoji || "").trim();

  if (emojiFromPayload) {
    return emojiFromPayload;
  }

  const fallbackEmoji = countryCodeToFlagEmoji(option.countryCode);

  return fallbackEmoji || "🏳️";
};

function AddAccountModal({ isOpen, onClose, onCreated, selectedAccount }) {
  const { t } = useTranslate();
  const [formState, setFormState] = useState(initialForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCurrencyOpen, setIsCurrencyOpen] = useState(false);
  const [currencySearch, setCurrencySearch] = useState("");
  const currencyDropdownRef = useRef(null);

  const accountTypeOptions = [
    { value: "BANK", label: t("addAccount.bank", "Bank") },
    { value: "CASH", label: t("addAccount.cash", "Cash") },
    { value: "CREDIT", label: t("addAccount.credit", "Credit") },
  ];

  const defaultCurrencyOptions = useMemo(
    () => [
      {
        value: "AZN",
        label: t("addAccount.currencyAzn", "AZN - Azerbaijani Manat"),
      },
      {
        value: "USD",
        label: t("addAccount.currencyUsd", "USD - US Dollar"),
      },
      { value: "EUR", label: t("addAccount.currencyEur", "EUR - Euro") },
    ],
    [t],
  );

  const [currencyOptions, setCurrencyOptions] = useState(
    defaultCurrencyOptions,
  );

  useEffect(() => {
    setCurrencyOptions(defaultCurrencyOptions);
  }, [defaultCurrencyOptions]);

  useEffect(() => {
    if (!isCurrencyOpen) {
      return undefined;
    }

    const handleOutsideClick = (event) => {
      if (!currencyDropdownRef.current?.contains(event.target)) {
        setIsCurrencyOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsCurrencyOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isCurrencyOpen]);

  useEffect(() => {
    if (!isOpen) {
      setIsCurrencyOpen(false);
      setCurrencySearch("");
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && selectedAccount?.currency) {
      setFormState((prev) => ({
        ...prev,
        currency: String(selectedAccount.currency || "AZN").toUpperCase(),
      }));
    }
  }, [isOpen, selectedAccount?.currency]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let isActive = true;

    const loadCurrencies = async () => {
      try {
        const currencies = await financexApi.getCurrencies();

        if (!isActive || !Array.isArray(currencies)) {
          return;
        }

        const seenCodes = new Set();
        const nextOptions = currencies
          .map((item) => {
            const code = String(item?.code || "").toUpperCase();

            if (code.length !== 3 || seenCodes.has(code)) {
              return null;
            }

            seenCodes.add(code);

            const translatedOption = defaultCurrencyOptions.find(
              (option) => option.value === code,
            );

            const countryName =
              typeof item?.countryName === "string" && item.countryName.trim()
                ? item.countryName.trim()
                : Array.isArray(item?.countryNames) &&
                    typeof item.countryNames[0] === "string"
                  ? item.countryNames[0]
                  : "";

            const label = translatedOption
              ? translatedOption.label
              : countryName
                ? `${code} - ${countryName}`
                : code;

            return {
              value: code,
              label,
              isPopular: Boolean(item?.isPopular),
              countryCode: String(item?.countryCode || "").toUpperCase(),
              flagEmoji: String(item?.flagEmoji || ""),
            };
          })
          .filter(Boolean);

        if (nextOptions.length > 0) {
          setCurrencyOptions(nextOptions);

          setFormState((prev) => {
            const hasSelectedCurrency = nextOptions.some(
              (option) => option.value === prev.currency,
            );

            return hasSelectedCurrency
              ? prev
              : { ...prev, currency: nextOptions[0].value };
          });
        }
      } catch {
        if (isActive) {
          setCurrencyOptions(defaultCurrencyOptions);
        }
      }
    };

    void loadCurrencies();

    return () => {
      isActive = false;
    };
  }, [defaultCurrencyOptions, isOpen]);

  const mergedCurrencyOptions = useMemo(() => {
    const map = new Map();

    currencyOptions.forEach((option) => {
      const parsed = parseCurrencyOption(option);

      if (!parsed) {
        return;
      }

      map.set(parsed.value, {
        ...parsed,
        isPopular: parsed.isPopular,
      });
    });

    COMMON_CURRENCY_OPTIONS.forEach((option) => {
      if (!map.has(option.value)) {
        map.set(option.value, { ...option, isPopular: false });
      }
    });

    return Array.from(map.values());
  }, [currencyOptions]);

  const selectedCurrency = mergedCurrencyOptions.find(
    (option) => option.value === formState.currency,
  ) || {
    value: formState.currency || "AZN",
    name: formState.currency || "AZN",
    isPopular: false,
    countryCode: "",
    flagEmoji: "",
  };

  const normalizedSearch = currencySearch.trim().toLowerCase();

  const filteredPopularCurrencies = mergedCurrencyOptions.filter((option) => {
    if (!option.isPopular) {
      return false;
    }

    if (!normalizedSearch) {
      return true;
    }

    const searchTarget = `${option.value} ${option.name}`.toLowerCase();
    return searchTarget.includes(normalizedSearch);
  });

  const filteredAllCurrencies = mergedCurrencyOptions.filter((option) => {
    if (option.isPopular) {
      return false;
    }

    if (!normalizedSearch) {
      return true;
    }

    const searchTarget = `${option.value} ${option.name}`.toLowerCase();
    return searchTarget.includes(normalizedSearch);
  });

  const hasCurrencyResults =
    filteredPopularCurrencies.length > 0 || filteredAllCurrencies.length > 0;

  if (!isOpen) {
    return null;
  }

  const selectCurrency = (currencyCode) => {
    setFormState((prev) => ({ ...prev, currency: currencyCode }));
    setIsCurrencyOpen(false);
    setCurrencySearch("");
  };

  const handleClose = () => {
    setFormState(initialForm);
    setError("");
    onClose?.();
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormState((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!formState.name.trim()) {
      setError(t("addAccount.nameRequired", "Account name is required."));
      return;
    }

    const parsedBalance = Number(formState.balance);
    if (!Number.isFinite(parsedBalance)) {
      setError(t("addAccount.balanceNumeric", "Balance must be numeric."));
      return;
    }

    if (!formState.currency || formState.currency.trim().length !== 3) {
      setError(
        t(
          "addAccount.currencyCode",
          "Currency must be a 3-letter code (e.g., AZN).",
        ),
      );
      return;
    }

    setIsSubmitting(true);

    try {
      await financexApi.createAccount({
        name: formState.name.trim(),
        type: formState.type,
        balance: parsedBalance,
        currency: formState.currency.trim().toUpperCase(),
      });

      setFormState(initialForm);
      onCreated?.();
      onClose?.();
    } catch (submitError) {
      setError(
        submitError.message ||
          t("addAccount.createFailed", "Failed to create account."),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.backdrop} role="presentation" onClick={handleClose}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-account-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.head}>
          <div>
            <h2 id="add-account-title">
              {t("addAccount.title", "Add New Account")}
            </h2>
            <p>
              {t(
                "addAccount.subtitle",
                "Configure your wealth parameters for precise management.",
              )}
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={handleClose}
          >
            <CloseRoundedIcon sx={{ fontSize: 24 }} />
          </button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.label} htmlFor="name">
            {t("addAccount.accountName", "Account Name")}
          </label>
          <Input
            id="name"
            name="name"
            className={styles.input}
            placeholder={t(
              "addAccount.accountNamePlaceholder",
              "e.g. Platinum Reserve Savings",
            )}
            value={formState.name}
            onChange={handleChange}
            required
          />

          <div className={styles.twoCol}>
            <div>
              <label className={styles.label} htmlFor="type">
                {t("addAccount.accountType", "Account Type")}
              </label>
              <Select
                id="type"
                name="type"
                className={styles.input}
                value={formState.type}
                onChange={handleChange}
              >
                {accountTypeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className={styles.label} htmlFor="currency">
                {t("addAccount.currency", "Currency")}
              </label>
              <div className={styles.currencySelect} ref={currencyDropdownRef}>
                <button
                  id="currency"
                  type="button"
                  className={styles.currencyTrigger}
                  aria-haspopup="listbox"
                  aria-expanded={isCurrencyOpen}
                  onClick={() => setIsCurrencyOpen((prev) => !prev)}
                >
                  <span className={styles.currencyValue}>
                    <span className={styles.currencyFlag}>
                      {getCurrencyFlagEmoji(selectedCurrency)}
                    </span>
                    <span className={styles.currencyText}>
                      <strong>{selectedCurrency.value}</strong>{" "}
                      {selectedCurrency.name}
                    </span>
                  </span>
                  <KeyboardArrowDownRoundedIcon
                    className={styles.currencyArrow}
                    sx={{ fontSize: 22 }}
                  />
                </button>

                {isCurrencyOpen ? (
                  <div className={styles.currencyDropdown} role="listbox">
                    <div className={styles.currencySearchWrap}>
                      <SearchRoundedIcon sx={{ fontSize: 20 }} />
                      <input
                        type="text"
                        className={styles.currencySearchInput}
                        placeholder={t(
                          "addAccount.searchCurrencies",
                          "Search currencies...",
                        )}
                        value={currencySearch}
                        onChange={(event) =>
                          setCurrencySearch(event.target.value)
                        }
                        autoFocus
                      />
                    </div>

                    {!hasCurrencyResults ? (
                      <p className={styles.currencyEmpty}>
                        {t(
                          "addAccount.noCurrenciesFound",
                          "No currencies found",
                        )}
                      </p>
                    ) : (
                      <div className={styles.currencyList}>
                        {filteredPopularCurrencies.length > 0 ? (
                          <>
                            <p className={styles.currencyGroupTitle}>
                              {t("addAccount.popularCurrencies", "Popular")}
                            </p>
                            {filteredPopularCurrencies.map((option) => {
                              const isSelected =
                                option.value === formState.currency;

                              return (
                                <button
                                  key={`popular-${option.value}`}
                                  type="button"
                                  className={styles.currencyOption}
                                  onClick={() => selectCurrency(option.value)}
                                >
                                  <span className={styles.currencyOptionLeft}>
                                    <span className={styles.currencyFlag}>
                                      {getCurrencyFlagEmoji(option)}
                                    </span>
                                    <span>
                                      <strong>{option.value}</strong>{" "}
                                      {option.name}
                                    </span>
                                  </span>
                                  {isSelected ? (
                                    <CheckRoundedIcon sx={{ fontSize: 20 }} />
                                  ) : null}
                                </button>
                              );
                            })}
                          </>
                        ) : null}

                        {filteredAllCurrencies.length > 0 ? (
                          <>
                            <p className={styles.currencyGroupTitle}>
                              {t("addAccount.allCurrencies", "All currencies")}
                            </p>
                            {filteredAllCurrencies.map((option) => {
                              const isSelected =
                                option.value === formState.currency;

                              return (
                                <button
                                  key={`all-${option.value}`}
                                  type="button"
                                  className={styles.currencyOption}
                                  onClick={() => selectCurrency(option.value)}
                                >
                                  <span className={styles.currencyOptionLeft}>
                                    <span className={styles.currencyFlag}>
                                      {getCurrencyFlagEmoji(option)}
                                    </span>
                                    <span>
                                      <strong>{option.value}</strong>{" "}
                                      {option.name}
                                    </span>
                                  </span>
                                  {isSelected ? (
                                    <CheckRoundedIcon sx={{ fontSize: 20 }} />
                                  ) : null}
                                </button>
                              );
                            })}
                          </>
                        ) : null}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <label className={styles.label} htmlFor="balance">
            {t("addAccount.initialBalance", "Initial Balance")}
          </label>
          <div className={styles.balanceWrap}>
            <Input
              id="balance"
              name="balance"
              className={styles.balanceInput}
              type="number"
              variant="bare"
              step="0.01"
              placeholder="0.00"
              value={formState.balance}
              onChange={handleChange}
              required
            />
            <span className={styles.balanceSuffix}>{formState.currency}</span>
          </div>

          <label className={styles.label} htmlFor="description">
            {t("addAccount.description", "Description")}
          </label>
          <textarea
            id="description"
            name="description"
            className={styles.textarea}
            placeholder={t(
              "addAccount.descriptionPlaceholder",
              "Additional details or account purpose...",
            )}
            value={formState.description}
            onChange={handleChange}
            rows={4}
          />

          <ErrorBanner message={error} />

          <div className={styles.actions}>
            <Button
              type="button"
              variant="secondary"
              className={styles.cancelBtn}
              onClick={handleClose}
            >
              {t("addAccount.cancel", "Cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? t("addAccount.creating", "Creating...")
                : t("addAccount.create", "Create Account")}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddAccountModal;
