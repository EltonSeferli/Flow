import { useEffect, useMemo, useState } from "react";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Button from "../button/Button";
import ErrorBanner from "../errorBanner/ErrorBanner";
import Input from "../input/Input";
import Select from "../select/Select";
import { financexApi } from "../../../api/financexApi";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./EditAccountModal.module.css";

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
    if (!isOpen) {
      return;
    }

    let isActive = true;

    const loadPopularCurrencies = async () => {
      try {
        const popularCurrencies = await financexApi.getPopularCurrencies();

        if (!isActive || !Array.isArray(popularCurrencies)) {
          return;
        }

        const seenCodes = new Set();
        const nextOptions = popularCurrencies
          .map((item) => {
            const code = String(item?.code || "").toUpperCase();

            if (code.length !== 3 || seenCodes.has(code)) {
              return null;
            }

            seenCodes.add(code);

            const known = defaultCurrencyOptions.find(
              (option) => option.value === code,
            );

            if (known) {
              return known;
            }

            const countryName =
              typeof item?.countryName === "string" && item.countryName.trim()
                ? item.countryName.trim()
                : Array.isArray(item?.countryNames) &&
                    typeof item.countryNames[0] === "string"
                  ? item.countryNames[0]
                  : "";

            return {
              value: code,
              label: countryName ? `${code} - ${countryName}` : code,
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

    void loadPopularCurrencies();

    return () => {
      isActive = false;
    };
  }, [defaultCurrencyOptions, formState.currency, isOpen]);

  if (!isOpen) {
    return null;
  }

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
              <Select
                id="edit-currency"
                name="currency"
                className={styles.input}
                value={formState.currency}
                onChange={onChange}
              >
                {currencyOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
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
