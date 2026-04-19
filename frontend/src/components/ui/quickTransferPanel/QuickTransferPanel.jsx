import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import { useEffect, useState } from "react";
import { financexApi } from "../../../api/financexApi";
import { useTranslate } from "../../../context/TranslateContext";
import Button from "../button/Button";
import ErrorBanner from "../errorBanner/ErrorBanner";
import Input from "../input/Input";
import styles from "./QuickTransferPanel.module.css";

function QuickTransferPanel({ accounts = [], onTransferSuccess }) {
  const { t } = useTranslate();
  const [fromAccountId, setFromAccountId] = useState("");
  const [toAccountId, setToAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!accounts.length) {
      setFromAccountId("");
      setToAccountId("");
      return;
    }

    const fromId = String(accounts[0].id);
    const toId = accounts[1] ? String(accounts[1].id) : "";
    setFromAccountId(fromId);
    setToAccountId(toId);
  }, [accounts]);

  const selectedFromAccount = accounts.find(
    (account) => String(account.id) === String(fromAccountId),
  );

  const availableDestinationAccounts = accounts.filter(
    (account) => String(account.id) !== String(fromAccountId),
  );

  const handleTransfer = async () => {
    setError("");
    setSuccessMessage("");

    const parsedAmount = Number(amount);
    if (!fromAccountId || !toAccountId) {
      setError(
        t(
          "transactions.transferBothAccountsRequired",
          "Both From and To Account are required for TRANSFER.",
        ),
      );
      return;
    }

    if (String(fromAccountId) === String(toAccountId)) {
      setError(
        t(
          "transactions.transferAccountsMustDiffer",
          "From and To Account cannot be the same.",
        ),
      );
      return;
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError(
        t(
          "transactions.amountMustBePositive",
          "Amount must be a positive numeric value.",
        ),
      );
      return;
    }

    setIsSubmitting(true);

    try {
      await financexApi.createTransaction({
        type: "TRANSFER",
        amount: parsedAmount,
        from_account_id: Number(fromAccountId),
        to_account_id: Number(toAccountId),
        description: t(
          "components.quickTransferPanel.quickTransfer",
          "Quick transfer",
        ),
      });

      setAmount("");
      setSuccessMessage(
        t(
          "components.quickTransferPanel.success",
          "Transfer completed successfully.",
        ),
      );
      await onTransferSuccess?.();
    } catch (transferError) {
      setError(
        transferError.message ||
          t("components.quickTransferPanel.failed", "Transfer failed."),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className={styles.panel}>
      <div className={styles.titleRow}>
        <span className={styles.iconWrap}>
          <SwapHorizRoundedIcon sx={{ fontSize: 16 }} />
        </span>
        <h3>
          {t(
            "components.quickTransferPanel.title",
            "Quick Transfer between Accounts",
          )}
        </h3>
      </div>

      <div className={styles.formGrid}>
        <label className={styles.field}>
          <span>
            {t("components.addRecordModal.fromAccount", "From Account")}
          </span>
          <div className={styles.selectWrap}>
            <select
              className={styles.select}
              value={fromAccountId}
              onChange={(event) => {
                setFromAccountId(event.target.value);
                if (event.target.value === toAccountId) {
                  setToAccountId("");
                }
              }}
            >
              <option value="">
                {t("components.addRecordModal.selectSource", "Select source")}
              </option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
            <KeyboardArrowDownRoundedIcon sx={{ fontSize: 16 }} />
          </div>
        </label>

        <div className={styles.arrow}>→</div>

        <label className={styles.field}>
          <span>{t("components.addRecordModal.toAccount", "To Account")}</span>
          <div className={styles.selectWrap}>
            <select
              className={styles.select}
              value={toAccountId}
              onChange={(event) => setToAccountId(event.target.value)}
            >
              <option value="">
                {t(
                  "components.addRecordModal.selectDestination",
                  "Select destination",
                )}
              </option>
              {availableDestinationAccounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
            <KeyboardArrowDownRoundedIcon sx={{ fontSize: 16 }} />
          </div>
        </label>

        <label className={styles.field}>
          <span>
            {t(
              "components.quickTransferPanel.amountWithCurrency",
              "Amount ({currency})",
              {
                currency: selectedFromAccount?.currency || "AZN",
              },
            )}
          </span>
          <Input
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            variant="bare"
            className={styles.input}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </label>
      </div>

      <ErrorBanner message={error} />
      {successMessage ? (
        <p className={styles.successMessage}>{successMessage}</p>
      ) : null}

      <div className={styles.actions}>
        <Button
          onClick={handleTransfer}
          disabled={isSubmitting || accounts.length < 2}
        >
          {isSubmitting
            ? t("components.quickTransferPanel.transferring", "Transferring...")
            : t(
                "components.quickTransferPanel.confirmTransfer",
                "Confirm Transfer",
              )}
        </Button>
      </div>
    </section>
  );
}

export default QuickTransferPanel;
