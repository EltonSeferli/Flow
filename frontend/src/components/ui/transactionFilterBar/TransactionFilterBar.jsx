import FilterAltRoundedIcon from "@mui/icons-material/FilterAltRounded";
import Button from "../button/Button";
import styles from "./TransactionFilterBar.module.css";

function TransactionFilterBar() {
  return (
    <div className={styles.row}>
      <div className={styles.filters}>
        <Button variant="secondary" size="sm" className={styles.filterBtn}>
          <FilterAltRoundedIcon sx={{ fontSize: 14 }} />
          All Filters
        </Button>
        <button type="button" className={`${styles.pill} ${styles.active}`}>
          All Time
        </button>
        <button type="button" className={styles.pill}>
          This Month
        </button>
        <button type="button" className={styles.pill}>
          Past 90 Days
        </button>
      </div>
      <p className={styles.summary}>Showing 48 of 1,240 records</p>
    </div>
  );
}

export default TransactionFilterBar;
