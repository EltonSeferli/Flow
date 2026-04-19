import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../components/ui/button/Button";
import ErrorBanner from "../../components/ui/errorBanner/ErrorBanner";
import Input from "../../components/ui/input/Input";
import Select from "../../components/ui/select/Select";
import { financexApi } from "../../api/financexApi";
import { useTranslate } from "../../context/TranslateContext";
import styles from "./AddAccountPage.module.css";

const initialForm = {
  name: "",
  type: "BANK",
  balance: "0",
  currency: "AZN",
  description: "",
};

function AddAccountPage() {
  const navigate = useNavigate();
  const { t } = useTranslate();
  const [formState, setFormState] = useState(initialForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const accountTypeOptions = [
    { value: "BANK", label: t("addAccount.bank", "Bank") },
    { value: "CASH", label: t("addAccount.cash", "Cash") },
    { value: "CREDIT", label: t("addAccount.credit", "Credit") },
  ];

  const currencyOptions = [
    {
      value: "AZN",
      label: t("addAccount.currencyAzn", "AZN - Azerbaijani Manat"),
    },
    { value: "USD", label: t("addAccount.currencyUsd", "USD - US Dollar") },
    { value: "EUR", label: t("addAccount.currencyEur", "EUR - Euro") },
  ];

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

      navigate("/accounts", { replace: true });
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
    <section className={styles.page}>
      <div className={styles.cardWrap}>
        <div className={styles.card}>
          <h1 className={styles.title}>
            {t("addAccount.title", "Add New Account")}
          </h1>
          <p className={styles.subtitle}>
            {t(
              "addAccount.subtitle",
              "Configure your wealth parameters for precise management.",
            )}
          </p>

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
                <Select
                  id="currency"
                  name="currency"
                  className={styles.input}
                  value={formState.currency}
                  onChange={handleChange}
                >
                  {currencyOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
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
                onClick={() => navigate("/accounts")}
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
    </section>
  );
}

export default AddAccountPage;
