import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./AccountSummaryCard.module.css";

function AccountSummaryCard({
  icon,
  title,
  accountType,
  balance,
  currency,
  onDetailsClick,
}) {
  const { t } = useTranslate();

  return (
    <article className={styles.card}>
      <div className={styles.headRow}>
        <div className={styles.titleGroup}>
          <span className={styles.iconWrap}>{icon}</span>
          <h3>{title}</h3>
        </div>
      </div>

      <p className={styles.accountType}>{accountType}</p>
      <p className={styles.caption}>
        {t("components.accountSummary.availableBalance", "Available Balance")}
      </p>
      <p className={styles.balance}>
        {balance} <span>{currency || "AZN"}</span>
      </p>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.linkBtn}
          onClick={onDetailsClick}
        >
          <VisibilityRoundedIcon sx={{ fontSize: 14 }} />
          {t("goals.details", "Details")}
        </button>
      </div>
    </article>
  );
}

export default AccountSummaryCard;
