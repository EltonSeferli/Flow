import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import { useEffect, useState } from "react";
import { financexApi } from "../../../api/financexApi";
import Button from "../button/Button";
import ErrorBanner from "../errorBanner/ErrorBanner";
import styles from "./QuickTransferPanel.module.css";

function QuickTransferPanel({ accounts = [], onTransferSuccess }) {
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
      setError("From ve To account secimi mutleqdir.");
      return;
    }

    if (String(fromAccountId) === String(toAccountId)) {
      setError("Gonderen ve alan hesab eyni ola bilmez.");
      return;
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Mebleg 0-dan boyuk numeric deyer olmalidir.");
      return;
    }

    setIsSubmitting(true);

    try {
      await financexApi.createTransaction({
        type: "TRANSFER",
        amount: parsedAmount,
        from_account_id: Number(fromAccountId),
        to_account_id: Number(toAccountId),
        description: "Quick transfer",
      });

      setAmount("");
      setSuccessMessage("Transfer ugurla tamamlandi.");
      await onTransferSuccess?.();
    } catch (transferError) {
      setError(transferError.message || "Transfer ugursuz oldu.");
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
        <h3>Quick Transfer between Accounts</h3>
      </div>

      <div className={styles.formGrid}>
        <label className={styles.field}>
          <span>From Account</span>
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
              <option value="">Select source</option>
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
          <span>To Account</span>
          <div className={styles.selectWrap}>
            <select
              className={styles.select}
              value={toAccountId}
              onChange={(event) => setToAccountId(event.target.value)}
            >
              <option value="">Select destination</option>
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
          <span>Amount ({selectedFromAccount?.currency || "AZN"})</span>
          <input
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            className={styles.input}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </label>
      </div>

      <ErrorBanner message={error || successMessage} />

      <div className={styles.actions}>
        <Button
          onClick={handleTransfer}
          disabled={isSubmitting || accounts.length < 2}
        >
          {isSubmitting ? "Transferring..." : "Confirm Transfer"}
        </Button>
      </div>
    </section>
  );
}

export default QuickTransferPanel;
