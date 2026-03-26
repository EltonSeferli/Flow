import MoreVertRoundedIcon from "@mui/icons-material/MoreVertRounded";
import styles from "./ExpenditureDistributionCard.module.css";

const segments = [
  { label: "Housing & Utilities", value: 40 },
  { label: "Operations", value: 25 },
  { label: "Logistics", value: 20 },
  { label: "Miscellaneous", value: 15 },
];

function ExpenditureDistributionCard() {
  return (
    <article className={styles.card}>
      <div className={styles.head}>
        <div>
          <h3>Expenditure Distribution</h3>
          <p>Categorized by primary cost centers</p>
        </div>
        <button type="button" className={styles.menuBtn}>
          <MoreVertRoundedIcon sx={{ fontSize: 18 }} />
        </button>
      </div>

      <div className={styles.content}>
        <div className={styles.donutWrap}>
          <div className={styles.donut}>
            <div className={styles.center}>
              <strong>$4,200</strong>
              <span>Total Exp</span>
            </div>
          </div>
        </div>

        <div className={styles.legend}>
          {segments.map((item) => (
            <div key={item.label} className={styles.legendRow}>
              <span>{item.label}</span>
              <strong>{item.value}%</strong>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}

export default ExpenditureDistributionCard;
