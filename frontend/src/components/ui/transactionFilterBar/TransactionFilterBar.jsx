import FilterAltRoundedIcon from "@mui/icons-material/FilterAltRounded";
import Button from "../button/Button";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./TransactionFilterBar.module.css";

function TransactionFilterBar({
  startItem = 0,
  endItem = 0,
  totalItems = 0,
  filters,
  categories,
  accounts,
  onChange,
}) {
  const { t } = useTranslate();
  const summaryText =
    totalItems > 0
      ? t(
          "components.transactionFilterBar.showingRecords",
          "Showing {start}-{end} of {total} records",
          {
            start: startItem,
            end: endItem,
            total: totalItems,
          },
        )
      : t(
          "components.transactionFilterBar.showingZero",
          "Showing 0 of 0 records",
        );

  const handleSelectChange = (event) => {
    const { name, value } = event.target;
    onChange?.({
      ...filters,
      [name]: value,
    });
  };

  const clearFilters = () => {
    onChange?.({
      type: "",
      categoryId: "",
      accountId: "",
    });
  };

  return (
    <div className={styles.row}>
      <div className={styles.filters}>
        <Button
          variant="secondary"
          size="sm"
          className={styles.filterBtn}
          onClick={clearFilters}
        >
          <FilterAltRoundedIcon sx={{ fontSize: 14 }} />
          {t("components.transactionFilterBar.clearFilters", "Clear Filters")}
        </Button>
        <select
          name="type"
          className={styles.select}
          value={filters?.type || ""}
          onChange={handleSelectChange}
        >
          <option value="">
            {t("components.transactionFilterBar.allTypes", "All Types")}
          </option>
          <option value="INCOME">
            {t("transactions.typeIncome", "Income")}
          </option>
          <option value="EXPENSE">
            {t("transactions.typeExpense", "Expense")}
          </option>
          <option value="TRANSFER">
            {t("transactions.typeTransfer", "Transfer")}
          </option>
        </select>
        <select
          name="categoryId"
          className={styles.select}
          value={filters?.categoryId || ""}
          onChange={handleSelectChange}
        >
          <option value="">
            {t(
              "components.transactionFilterBar.allCategories",
              "All Categories",
            )}
          </option>
          {(categories || []).map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        <select
          name="accountId"
          className={styles.select}
          value={filters?.accountId || ""}
          onChange={handleSelectChange}
        >
          <option value="">
            {t("components.transactionFilterBar.allAccounts", "All Accounts")}
          </option>
          {(accounts || []).map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
        </select>
      </div>
      <p className={styles.summary}>{summaryText}</p>
    </div>
  );
}

export default TransactionFilterBar;
