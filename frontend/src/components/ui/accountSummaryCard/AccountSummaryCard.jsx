import MoreHorizRoundedIcon from "@mui/icons-material/MoreHorizRounded";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import styles from "./AccountSummaryCard.module.css";

function AccountSummaryCard({ icon, title, accountType, balance }) {
  return (
    <article className={styles.card}>
      <div className={styles.headRow}>
        <div className={styles.titleGroup}>
          <span className={styles.iconWrap}>{icon}</span>
          <h3>{title}</h3>
        </div>
        <button type="button" className={styles.menuBtn}>
          <MoreHorizRoundedIcon sx={{ fontSize: 18 }} />
        </button>
      </div>

      <p className={styles.accountType}>{accountType}</p>
      <p className={styles.caption}>Available Balance</p>
      <p className={styles.balance}>
        {balance} <span>AZN</span>
      </p>

      <div className={styles.actions}>
        <button type="button" className={styles.linkBtn}>
          <SwapHorizRoundedIcon sx={{ fontSize: 14 }} />
          Transfer
        </button>
        <button type="button" className={styles.linkBtn}>
          <VisibilityRoundedIcon sx={{ fontSize: 14 }} />
          Details
        </button>
      </div>
    </article>
  );
}

export default AccountSummaryCard;
