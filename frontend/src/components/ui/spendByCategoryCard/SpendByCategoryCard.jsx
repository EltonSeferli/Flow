import styles from "./SpendByCategoryCard.module.css";
import { useTranslate } from "../../../context/TranslateContext";

function SpendByCategoryCard({ items }) {
  const { t } = useTranslate();

  return (
    <article className={styles.card}>
      <h3 className={styles.title}>
        {t("components.spendByCategory.title", "Spend by Category")}
      </h3>
      <div className={styles.list}>
        {items.map((item) => (
          <div key={item.name} className={styles.item}>
            <div className={styles.row}>
              <span>{item.name}</span>
              <strong>{item.value}%</strong>
            </div>
            <div className={styles.track}>
              <span
                className={styles.bar}
                style={{ width: `${item.value}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}

export default SpendByCategoryCard;
