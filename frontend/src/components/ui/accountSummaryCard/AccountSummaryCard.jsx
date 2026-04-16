import EditRoundedIcon from "@mui/icons-material/EditRounded";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./AccountSummaryCard.module.css";

function AccountSummaryCard({
  icon,
  title,
  accountType,
  balance,
  currency,
  onMenuClick,
}) {
  const { t } = useTranslate();

  return (
    <article className={styles.card}>
      <div className={styles.headRow}>
        <div className={styles.titleGroup}>
          <span className={styles.iconWrap}>{icon}</span>
          <h3>{title}</h3>
        </div>
        <button type="button" className={styles.menuBtn} onClick={onMenuClick}>
          <EditRoundedIcon sx={{ fontSize: 18 }} />
        </button>
      </div>

      <p className={styles.accountType}>{accountType}</p>
      <p className={styles.caption}>
        {t("components.accountSummary.availableBalance", "Available Balance")}
      </p>
      <p className={styles.balance}>
        {balance} <span>{currency || "AZN"}</span>
      </p>

      <div className={styles.actions}>
        <button type="button" className={styles.linkBtn}>
          <SwapHorizRoundedIcon sx={{ fontSize: 14 }} />
          {t("transactions.typeTransfer", "Transfer")}
        </button>
        <button type="button" className={styles.linkBtn}>
          <VisibilityRoundedIcon sx={{ fontSize: 14 }} />
          {t("goals.details", "Details")}
        </button>
      </div>
    </article>
  );
}

export default AccountSummaryCard;
