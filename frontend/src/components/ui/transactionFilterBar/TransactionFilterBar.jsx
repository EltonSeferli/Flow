import FilterAltRoundedIcon from "@mui/icons-material/FilterAltRounded";
import Button from "../button/Button";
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
  const summaryText =
    totalItems > 0
      ? `Showing ${startItem}-${endItem} of ${totalItems} records`
      : "Showing 0 of 0 records";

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
          Clear Filters
        </Button>
        <select
          name="type"
          className={styles.select}
          value={filters?.type || ""}
          onChange={handleSelectChange}
        >
          <option value="">All Types</option>
          <option value="INCOME">Income</option>
          <option value="EXPENSE">Expense</option>
          <option value="TRANSFER">Transfer</option>
        </select>
        <select
          name="categoryId"
          className={styles.select}
          value={filters?.categoryId || ""}
          onChange={handleSelectChange}
        >
          <option value="">All Categories</option>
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
          <option value="">All Accounts</option>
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
