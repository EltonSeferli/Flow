import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../components/ui/button/Button";
import ErrorBanner from "../../components/ui/errorBanner/ErrorBanner";
import { financexApi } from "../../api/financexApi";
import styles from "./AddAccountPage.module.css";

const initialForm = {
  name: "",
  type: "BANK",
  balance: "0",
  currency: "AZN",
  description: "",
};

const accountTypeOptions = [
  { value: "BANK", label: "Bank" },
  { value: "CASH", label: "Cash" },
  { value: "CREDIT", label: "Credit" },
];

const currencyOptions = [
  { value: "AZN", label: "AZN - Azerbaijani Manat" },
  { value: "USD", label: "USD - US Dollar" },
  { value: "EUR", label: "EUR - Euro" },
];

function AddAccountPage() {
  const navigate = useNavigate();
  const [formState, setFormState] = useState(initialForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormState((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!formState.name.trim()) {
      setError("Account name mutleqdir.");
      return;
    }

    const parsedBalance = Number(formState.balance);
    if (!Number.isFinite(parsedBalance)) {
      setError("Balance numeric deyer olmalidir.");
      return;
    }

    if (!formState.currency || formState.currency.trim().length !== 3) {
      setError("Currency 3 herfli kod olmalidir (meselen: AZN).");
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
      setError(submitError.message || "Hesab yaradilarken xeta bas verdi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className={styles.page}>
      <div className={styles.cardWrap}>
        <div className={styles.card}>
          <h1 className={styles.title}>Add New Account</h1>
          <p className={styles.subtitle}>
            Configure your wealth parameters for precise management.
          </p>

          <form className={styles.form} onSubmit={handleSubmit}>
            <label className={styles.label} htmlFor="name">
              Account Name
            </label>
            <input
              id="name"
              name="name"
              className={styles.input}
              placeholder="e.g. Platinum Reserve Savings"
              value={formState.name}
              onChange={handleChange}
              required
            />

            <div className={styles.twoCol}>
              <div>
                <label className={styles.label} htmlFor="type">
                  Account Type
                </label>
                <select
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
                </select>
              </div>

              <div>
                <label className={styles.label} htmlFor="currency">
                  Currency
                </label>
                <select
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
                </select>
              </div>
            </div>

            <label className={styles.label} htmlFor="balance">
              Initial Balance
            </label>
            <div className={styles.balanceWrap}>
              <input
                id="balance"
                name="balance"
                className={styles.balanceInput}
                type="number"
                step="0.01"
                placeholder="0.00"
                value={formState.balance}
                onChange={handleChange}
                required
              />
              <span className={styles.balanceSuffix}>{formState.currency}</span>
            </div>

            <label className={styles.label} htmlFor="description">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              className={styles.textarea}
              placeholder="Additional details or account purpose..."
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
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Creating..." : "Create Account"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

export default AddAccountPage;
