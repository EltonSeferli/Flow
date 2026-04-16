import styles from "./AccountUtilizationCard.module.css";
import { useTranslate } from "../../../context/TranslateContext";

function AccountUtilizationCard({ items }) {
  const { t } = useTranslate();

  return (
    <article className={styles.card}>
      <h3>{t("components.accountUtilization.title", "Account Utilization")}</h3>
      <div className={styles.list}>
        {items.map((item) => (
          <div key={item.label} className={styles.item}>
            <div className={styles.row}>
              <span>{item.label}</span>
              <strong>{item.value}%</strong>
            </div>
            <div className={styles.track}>
              <span
                className={styles.bar}
                style={{ width: `${item.value}%`, background: item.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}

export default AccountUtilizationCard;
