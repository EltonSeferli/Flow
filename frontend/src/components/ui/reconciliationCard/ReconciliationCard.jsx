import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import styles from "./ReconciliationCard.module.css";

function ReconciliationCard() {
  return (
    <article className={styles.card}>
      <InfoOutlinedIcon sx={{ fontSize: 22 }} className={styles.infoIcon} />
      <h4>Weekly Reconciliation Status</h4>
      <p>
        Last automated sweep performed on Oct 24, 2024 at 02:00 AM. 4 pending
        manual approvals required.
      </p>
      <button type="button" className={styles.linkBtn}>
        View Exceptions
      </button>
      <button type="button" className={styles.fab}>
        <AddRoundedIcon sx={{ fontSize: 22 }} />
      </button>
    </article>
  );
}

export default ReconciliationCard;
