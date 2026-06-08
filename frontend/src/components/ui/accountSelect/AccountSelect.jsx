import { useEffect, useMemo, useRef, useState } from "react";
import AccountBalanceRoundedIcon from "@mui/icons-material/AccountBalanceRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import { formatCurrency } from "../../../utils/format";
import styles from "./AccountSelect.module.css";

function AccountSelect({
  id,
  name,
  value = "",
  options = [],
  placeholder = "Select an account",
  emptyText = "No accounts available",
  disabled = false,
  className = "",
  onChange,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const classes = [styles.root, className].filter(Boolean).join(" ");

  const selectedAccount = useMemo(
    () => options.find((option) => String(option.id) === String(value)) || null,
    [options, value],
  );

  useEffect(() => {
    if (disabled) {
      setIsOpen(false);
    }
  }, [disabled]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleSelect = (nextValue) => {
    onChange?.(String(nextValue || ""));
    setIsOpen(false);
  };

  const selectedSubtitle = selectedAccount
    ? formatCurrency(selectedAccount.balance, selectedAccount.currency || "AZN")
    : "Choose an account with a visible balance.";

  return (
    <div ref={containerRef} className={classes}>
      <button
        id={id}
        type="button"
        name={name}
        className={styles.trigger}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${id}-listbox`}
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <span className={styles.triggerContent}>
          <span className={styles.triggerIcon}>
            <AccountBalanceRoundedIcon sx={{ fontSize: 18 }} />
          </span>

          <span className={styles.triggerText}>
            <span
              className={`${styles.triggerTitle} ${selectedAccount ? "" : styles.placeholder}`}
            >
              {selectedAccount ? selectedAccount.name : placeholder}
            </span>
            <span className={styles.triggerSubtitle}>{selectedSubtitle}</span>
          </span>
        </span>

        <KeyboardArrowDownRoundedIcon
          className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ""}`}
          sx={{ fontSize: 22 }}
        />
      </button>

      {isOpen ? (
        <div className={styles.dropdown} role="listbox" id={`${id}-listbox`}>
          <div className={styles.optionFrame}>
            <button
              type="button"
              className={`${styles.option} ${!value ? styles.optionSelected : ""}`}
              onClick={() => handleSelect("")}
            >
              <span className={styles.optionMain}>
                <span className={styles.optionDot} />
                <span className={styles.optionTextBlock}>
                  <span className={styles.optionTitle}>{placeholder}</span>
                  <span className={styles.optionSubtitle}>{emptyText}</span>
                </span>
              </span>
              {!value ? <CheckRoundedIcon sx={{ fontSize: 18 }} /> : null}
            </button>

            {options.length > 0 ? (
              options.map((option) => {
                const isSelected = String(option.id) === String(value);
                const balanceLabel = formatCurrency(
                  option.balance,
                  option.currency || "AZN",
                );

                return (
                  <button
                    key={option.id}
                    type="button"
                    className={`${styles.option} ${isSelected ? styles.optionSelected : ""}`}
                    onClick={() => handleSelect(option.id)}
                  >
                    <span className={styles.optionMain}>
                      <span className={styles.optionDot} />
                      <span className={styles.optionTextBlock}>
                        <span className={styles.optionTitle}>
                          {option.name}
                        </span>
                        <span className={styles.optionSubtitle}>
                          {option.currency || "AZN"}
                        </span>
                      </span>
                    </span>

                    <span className={styles.balanceChip}>{balanceLabel}</span>
                    {isSelected ? (
                      <CheckRoundedIcon sx={{ fontSize: 18 }} />
                    ) : null}
                  </button>
                );
              })
            ) : (
              <p className={styles.empty}>{emptyText}</p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default AccountSelect;
