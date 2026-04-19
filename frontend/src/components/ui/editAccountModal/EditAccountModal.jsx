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
import styles from "./EditAccountModal.module.css";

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

function EditAccountModal({
  isOpen,
  formState,
  error,
  isSaving,
  onChange,
  onClose,
  onSave,
  onDelete,
}) {
  const { t } = useTranslate();
  const [isCurrencyOpen, setIsCurrencyOpen] = useState(false);
  const [currencySearch, setCurrencySearch] = useState("");
  const currencyDropdownRef = useRef(null);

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
          const normalizedCurrentCurrency = String(
            formState.currency || "",
          ).toUpperCase();
          const hasCurrentCurrency = nextOptions.some(
            (option) => option.value === normalizedCurrentCurrency,
          );

          const safeOptions = hasCurrentCurrency
            ? nextOptions
            : [
                ...nextOptions,
                {
                  value: normalizedCurrentCurrency,
                  label:
                    defaultCurrencyOptions.find(
                      (option) => option.value === normalizedCurrentCurrency,
                    )?.label || normalizedCurrentCurrency,
                },
              ].filter((option) => option.value.length === 3);

          setCurrencyOptions(safeOptions);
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
  }, [defaultCurrencyOptions, formState.currency, isOpen]);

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
    onChange({
      target: {
        name: "currency",
        value: currencyCode,
      },
    });
    setIsCurrencyOpen(false);
    setCurrencySearch("");
  };

  return (
    <div className={styles.backdrop} role="presentation">
      <div className={styles.modal} role="dialog" aria-modal="true">
        <div className={styles.head}>
          <div>
            <h2>
              {t("components.editAccountModal.title", "Edit Account Details")}
            </h2>
            <p>
              {t(
                "components.editAccountModal.subtitle",
                "Modify account settings and balance information.",
              )}
            </p>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose}>
            <CloseRoundedIcon sx={{ fontSize: 24 }} />
          </button>
        </div>

        <div className={styles.body}>
          <label className={styles.label} htmlFor="edit-name">
            {t("addAccount.accountName", "Account Name")}
          </label>
          <Input
            id="edit-name"
            name="name"
            className={styles.input}
            value={formState.name}
            onChange={onChange}
          />

          <div className={styles.twoCol}>
            <div>
              <label className={styles.label} htmlFor="edit-type">
                {t("addAccount.accountType", "Account Type")}
              </label>
              <Select
                id="edit-type"
                name="type"
                className={styles.input}
                value={formState.type}
                onChange={onChange}
              >
                <option value="BANK">{t("addAccount.bank", "Bank")}</option>
                <option value="CASH">{t("addAccount.cash", "Cash")}</option>
                <option value="CREDIT">
                  {t("addAccount.credit", "Credit")}
                </option>
              </Select>
            </div>

            <div>
              <label className={styles.label} htmlFor="edit-currency">
                {t("addAccount.currency", "Currency")}
              </label>
              <div className={styles.currencySelect} ref={currencyDropdownRef}>
                <button
                  id="edit-currency"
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

          <label className={styles.label} htmlFor="edit-balance">
            {t("components.editAccountModal.currentBalance", "Current Balance")}
          </label>
          <div className={styles.balanceWrap}>
            <Input
              id="edit-balance"
              name="balance"
              className={styles.balanceInput}
              variant="bare"
              value={formState.balance}
              onChange={onChange}
              type="number"
              step="0.01"
            />
            <span className={styles.balanceSuffix}>{formState.currency}</span>
          </div>

          <ErrorBanner message={error} />
        </div>

        <div className={styles.footer}>
          <Button
            type="button"
            variant="secondary"
            className={styles.deleteBtn}
            onClick={onDelete}
          >
            {t("components.editAccountModal.deleteAccount", "Delete Account")}
          </Button>

          <div className={styles.rightActions}>
            <Button
              type="button"
              variant="secondary"
              className={styles.cancelBtn}
              onClick={onClose}
            >
              {t("common.cancel", "Cancel")}
            </Button>
            <Button onClick={onSave} disabled={isSaving}>
              {isSaving
                ? t("common.saving", "Saving...")
                : t("recurring.saveChanges", "Save Changes")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EditAccountModal;
